"use client"

/**
 * ============================================================================
 * IOTA CONTRACT INTEGRATION HOOK
 * ============================================================================
 * 
 * This hook contains ALL the contract interaction logic.
 * 
 * To customize your dApp, modify the configuration section below.
 * 
 * ============================================================================
 */

import { useState, useEffect } from "react"
import {
  useCurrentAccount,
  useIotaClient,
  useSignAndExecuteTransaction,
  useIotaClientQuery,
} from "@iota/dapp-kit"
import { Transaction } from "@iota/iota-sdk/transactions"
import { useNetworkVariable } from "@/lib/config"
import type { IotaObjectData } from "@iota/iota-sdk/client"

// ============================================================================
// CONTRACT CONFIGURATION
// ============================================================================
// Change these values to match your Move contract

export const CONTRACT_MODULE = "contract"
export const CONTRACT_METHODS = {
  CREATE: "create",
  REVOKE: "revoke",
  MARK_DISPENSED: "mark_dispensed",
  APPEND_FILL: "append_fill_event",
} as const

// Fallback package ID for testnet when config is not populated
const FALLBACK_PACKAGE_ID =
  "0xc925208bc43148316e247ee6deaa00b04813da950cd90d52fb726c3d0687b8b2"

// ============================================================================
// DATA EXTRACTION
// ============================================================================
// Modify this to extract data from your contract's object structure

type StatusLabel = "Active" | "Revoked" | "Dispensed"

export interface FillEvent {
  timestampMs: number
  quantity: number
  note: string
  pharmacy: string
}

export interface PrescriptionData {
  patientHash: string
  prescriber: string
  pharmacy: string
  drugCode: string
  dosage: string
  expiresAtMs: number
  status: StatusLabel
  ciphertextHash: string
  fills: FillEvent[]
}

export interface CreatePrescriptionInput {
  patientHash: string
  pharmacy: string
  drugCode: string
  dosage: string
  expiresAtMs: number
  ciphertextHash: string
}

export interface AppendFillInput {
  timestampMs: number
  quantity: number
  note: string
}

const STATUS_MAP: Record<string, StatusLabel> = {
  "1": "Active",
  "2": "Revoked",
  "3": "Dispensed",
}

function toBytesFromHexOrText(value: string): number[] {
  if (!value) return []
  const trimmed = value.trim()
  const hex = trimmed.startsWith("0x") ? trimmed.slice(2) : trimmed
  const hexMatch = /^[0-9a-fA-F]+$/.test(hex)
  if (hexMatch && hex.length % 2 === 0) {
    const bytes: number[] = []
    for (let i = 0; i < hex.length; i += 2) {
      bytes.push(parseInt(hex.slice(i, i + 2), 16))
    }
    return bytes
  }
  // fallback: utf8 encoding
  return Array.from(new TextEncoder().encode(trimmed))
}

function bytesToHex(bytes: number[] | string): string {
  if (typeof bytes === "string") return bytes
  return bytes.map((b) => b.toString(16).padStart(2, "0")).join("")
}

function parseVectorU8(value: any): number[] {
  if (Array.isArray(value)) {
    return value.map((v) => Number(v)).filter((v) => !Number.isNaN(v))
  }
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value)
      if (Array.isArray(parsed)) {
        return parsed.map((v) => Number(v)).filter((v) => !Number.isNaN(v))
      }
    } catch {
      // ignore parse errors
    }
  }
  return []
}

function getObjectFields(data: IotaObjectData): PrescriptionData | null {
  if (data.content?.dataType !== "moveObject") {
    return null
  }

  const fields = data.content.fields as any
  if (!fields) return null

  const statusRaw = String(fields.status ?? "")
  const status = STATUS_MAP[statusRaw]
  if (!status) return null

  const patientHash = bytesToHex(parseVectorU8(fields.patient_hash))
  const ciphertextHash = bytesToHex(parseVectorU8(fields.ciphertext_hash))
  const drugCode = new TextDecoder().decode(new Uint8Array(parseVectorU8(fields.drug_code)))
  const dosage = new TextDecoder().decode(new Uint8Array(parseVectorU8(fields.dosage)))

  const fillsRaw: any[] = Array.isArray(fields.fills) ? fields.fills : []
  const fills: FillEvent[] = fillsRaw.map((item) => {
    const eventFields = item.fields ?? item // depending on RPC shape
    return {
      timestampMs: Number(eventFields.timestamp_ms ?? 0),
      quantity: Number(eventFields.quantity ?? 0),
      note: new TextDecoder().decode(new Uint8Array(parseVectorU8(eventFields.note ?? []))),
      pharmacy: String(eventFields.pharmacy ?? ""),
    }
  })

  return {
    patientHash,
    prescriber: String(fields.prescriber),
    pharmacy: String(fields.pharmacy),
    drugCode,
    dosage,
    expiresAtMs: Number(fields.expires_at_ms ?? 0),
    status,
    ciphertextHash,
    fills,
  }
}

// ============================================================================
// MAIN HOOK
// ============================================================================

export interface ContractState {
  isLoading: boolean
  isPending: boolean
  isConfirming: boolean
  isConfirmed: boolean
  hash: string | undefined
  error: Error | null
}

export interface ContractActions {
  createPrescription: (input: CreatePrescriptionInput) => Promise<void>
  revoke: () => Promise<void>
  markDispensed: (input: AppendFillInput) => Promise<void>
  appendFillEvent: (input: AppendFillInput) => Promise<void>
  loadObject: (id: string) => void
  clearObject: () => void
}

export const useContract = () => {
  const currentAccount = useCurrentAccount()
  const address = currentAccount?.address
  const packageId = useNetworkVariable("packageId") || FALLBACK_PACKAGE_ID
  const iotaClient = useIotaClient()
  const { mutate: signAndExecute, isPending } = useSignAndExecuteTransaction()
  const [objectId, setObjectId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [hash, setHash] = useState<string | undefined>()
  const [transactionError, setTransactionError] = useState<Error | null>(null)

  // Load object ID from URL hash
  useEffect(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash.slice(1)
      if (hash) setObjectId(hash)
    }
  }, [])

  // Fetch object data
  const { data, isPending: isFetching, error: queryError, refetch } = useIotaClientQuery(
    "getObject",
    {
      id: objectId!,
      options: { showContent: true, showOwner: true },
    },
    {
      enabled: !!objectId,
    }
  )

  // Extract fields
  const fields = data?.data ? getObjectFields(data.data) : null
  const isPrescriber = fields?.prescriber?.toLowerCase() === address?.toLowerCase()
  const isPharmacy = fields?.pharmacy?.toLowerCase() === address?.toLowerCase()
  
  // Check if object exists but data extraction failed
  const objectExists = !!data?.data
  const hasValidData = !!fields

  // Create object
  const createPrescription = async (input: CreatePrescriptionInput) => {
    if (!packageId) return

    try {
      setIsLoading(true)
      setTransactionError(null)
      setHash(undefined)
      const tx = new Transaction()
      tx.moveCall({
        arguments: [
          tx.pure.vector("u8", toBytesFromHexOrText(input.patientHash)),
          tx.pure.address(input.pharmacy),
          tx.pure.vector("u8", toBytesFromHexOrText(input.drugCode)),
          tx.pure.vector("u8", toBytesFromHexOrText(input.dosage)),
          tx.pure.u64(BigInt(input.expiresAtMs)),
          tx.pure.vector("u8", toBytesFromHexOrText(input.ciphertextHash)),
        ],
        target: `${packageId}::${CONTRACT_MODULE}::${CONTRACT_METHODS.CREATE}`,
      })

      signAndExecute(
        { transaction: tx },
        {
          onSuccess: async ({ digest }) => {
            setHash(digest)
            try {
              const { effects } = await iotaClient.waitForTransaction({
                digest,
                options: { showEffects: true },
              })
              const newObjectId = effects?.created?.[0]?.reference?.objectId
              if (newObjectId) {
                setObjectId(newObjectId)
                if (typeof window !== "undefined") {
                  window.location.hash = newObjectId
                }
              }
            } catch (waitError) {
              console.error("Error waiting for transaction:", waitError)
            } finally {
              setIsLoading(false)
            }
          },
          onError: (err) => {
            const error = err instanceof Error ? err : new Error(String(err))
            setTransactionError(error)
            console.error("Error:", err)
            setIsLoading(false)
          },
        }
      )
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      setTransactionError(error)
      console.error("Error creating prescription:", err)
      setIsLoading(false)
    }
  }

  const revoke = async () => {
    if (!objectId || !packageId) return

    try {
      setIsLoading(true)
      setTransactionError(null)
      const tx = new Transaction()
      tx.moveCall({
        arguments: [tx.object(objectId)],
        target: `${packageId}::${CONTRACT_MODULE}::${CONTRACT_METHODS.REVOKE}`,
      })

      signAndExecute(
        { transaction: tx },
        {
          onSuccess: async ({ digest }) => {
            setHash(digest)
            await iotaClient.waitForTransaction({ digest })
            await refetch()
            setIsLoading(false)
          },
          onError: (err) => {
            const error = err instanceof Error ? err : new Error(String(err))
            setTransactionError(error)
            console.error("Error:", err)
            setIsLoading(false)
          },
        }
      )
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      setTransactionError(error)
      console.error("Error revoking:", err)
      setIsLoading(false)
    }
  }

  const markDispensed = async (input: AppendFillInput) => {
    if (!objectId || !packageId) return

    try {
      setIsLoading(true)
      setTransactionError(null)
      const tx = new Transaction()
      tx.moveCall({
        arguments: [
          tx.object(objectId),
          tx.pure.u64(BigInt(input.timestampMs)),
          tx.pure.u64(BigInt(input.quantity)),
          tx.pure.vector("u8", toBytesFromHexOrText(input.note)),
        ],
        target: `${packageId}::${CONTRACT_MODULE}::${CONTRACT_METHODS.MARK_DISPENSED}`,
      })

      signAndExecute(
        { transaction: tx },
        {
          onSuccess: async ({ digest }) => {
            setHash(digest)
            await iotaClient.waitForTransaction({ digest })
            await refetch()
            setIsLoading(false)
          },
          onError: (err) => {
            const error = err instanceof Error ? err : new Error(String(err))
            setTransactionError(error)
            console.error("Error:", err)
            setIsLoading(false)
          },
        }
      )
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      setTransactionError(error)
      console.error("Error marking dispensed:", err)
      setIsLoading(false)
    }
  }

  const appendFillEvent = async (input: AppendFillInput) => {
    if (!objectId || !packageId) return

    try {
      setIsLoading(true)
      setTransactionError(null)
      const tx = new Transaction()
      tx.moveCall({
        arguments: [
          tx.object(objectId),
          tx.pure.u64(BigInt(input.timestampMs)),
          tx.pure.u64(BigInt(input.quantity)),
          tx.pure.vector("u8", toBytesFromHexOrText(input.note)),
        ],
        target: `${packageId}::${CONTRACT_MODULE}::${CONTRACT_METHODS.APPEND_FILL}`,
      })

      signAndExecute(
        { transaction: tx },
        {
          onSuccess: async ({ digest }) => {
            setHash(digest)
            await iotaClient.waitForTransaction({ digest })
            await refetch()
            setIsLoading(false)
          },
          onError: (err) => {
            const error = err instanceof Error ? err : new Error(String(err))
            setTransactionError(error)
            console.error("Error:", err)
            setIsLoading(false)
          },
        }
      )
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      setTransactionError(error)
      console.error("Error appending fill:", err)
      setIsLoading(false)
    }
  }
  const loadObject = (id: string) => {
    if (!id) return
    setObjectId(id)
    if (typeof window !== "undefined") {
      window.location.hash = id
    }
  }

  const clearObject = () => {
    setObjectId(null)
    setTransactionError(null)
    if (typeof window !== "undefined") {
      window.location.hash = ""
    }
  }

  const actions: ContractActions = {
    createPrescription,
    revoke,
    markDispensed,
    appendFillEvent,
    loadObject,
    clearObject,
  }

  const contractState: ContractState = {
    isLoading: (isLoading && !objectId) || isPending || isFetching,
    isPending,
    isConfirming: false,
    isConfirmed: !!hash && !isLoading && !isPending,
    hash,
    error: queryError || transactionError,
  }

  return {
    data: fields,
    actions,
    state: contractState,
    objectId,
    isOwner: isPrescriber,
    isPrescriber,
    isPharmacy,
    objectExists,
    hasValidData,
  }
}

