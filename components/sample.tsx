"use client"

/**
 * ============================================================================
 * IOTA DAPP INTEGRATION COMPONENT
 * ============================================================================
 * 
 * This is the main integration component for your IOTA dApp.
 * 
 * All the contract logic is in hooks/useContract.ts
 * 
 * To customize your dApp, modify this file.
 * 
 * ============================================================================
 */

import { useCurrentAccount } from "@iota/dapp-kit"
import { useContract } from "@/hooks/useContract"
import {
  Button,
  Container,
  Flex,
  Heading,
  Text,
  Callout,
  Separator,
  Table,
} from "@radix-ui/themes"
import { useMemo, useState, ChangeEvent } from "react"
import ClipLoader from "react-spinners/ClipLoader"

const SampleIntegration = () => {
  const currentAccount = useCurrentAccount()
  const {
    data,
    actions,
    state,
    objectId,
    isOwner: isPrescriber,
    isPharmacy,
    objectExists,
    hasValidData,
  } = useContract()

  const [createInput, setCreateInput] = useState({
    patientHash: "",
    pharmacy: "",
    drugCode: "",
    dosage: "",
    expiresAtMs: Date.now() + 7 * 24 * 60 * 60 * 1000,
    ciphertextHash: "",
  })

  const [fillInput, setFillInput] = useState({
    timestampMs: Date.now(),
    quantity: 1,
    note: "Dispensed",
  })

  const [manualId, setManualId] = useState("")

  const isConnected = !!currentAccount
  const statusColor = useMemo(() => {
    if (!data) return "gray"
    if (data.status === "Revoked") return "red"
    if (data.status === "Dispensed") return "green"
    return "blue"
  }, [data])

  if (!isConnected) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}>
        <div style={{ maxWidth: "500px", width: "100%" }}>
          <Heading size="6" style={{ marginBottom: "1rem" }}>IOTA dApp</Heading>
          <Text>Please connect your wallet to interact with the contract.</Text>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: "100vh", padding: "1rem", background: "var(--gray-a2)" }}>
      <Container style={{ maxWidth: "800px", margin: "0 auto" }}>
        <Heading size="6" style={{ marginBottom: "2rem" }}>Prescription Vault</Heading>

        <Callout.Root color="gray" style={{ marginBottom: "1rem" }}>
          <Callout.Text>
            Manage a shared prescription object with prescriber/pharmacy workflows.
          </Callout.Text>
        </Callout.Root>

        <div style={{ marginBottom: "1.5rem" }}>
          <Heading size="4" style={{ marginBottom: "0.5rem" }}>Load existing prescription</Heading>
          <Flex gap="2" align="center">
            <input
              placeholder="Shared object ID"
              value={manualId}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setManualId(e.target.value)}
              style={{ width: "320px", padding: "8px", borderRadius: "6px", border: "1px solid var(--gray-a7)", background: "var(--color-panel)" }}
            />
            <Button onClick={() => actions.loadObject(manualId)}>Load</Button>
            <Button variant="soft" onClick={actions.clearObject}>Clear</Button>
          </Flex>
        </div>

        {!objectId ? (
          <div style={{ padding: "1rem", background: "var(--gray-a3)", borderRadius: "10px" }}>
            <Heading size="4" style={{ marginBottom: "0.75rem" }}>Create prescription</Heading>
            <Flex direction="column" gap="2">
              <input
                placeholder="Patient hash (hex or text)"
                value={createInput.patientHash}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setCreateInput({ ...createInput, patientHash: e.target.value })}
                style={{ padding: "8px", borderRadius: "6px", border: "1px solid var(--gray-a7)", background: "var(--color-panel)" }}
              />
              <input
                placeholder="Authorized pharmacy address"
                value={createInput.pharmacy}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setCreateInput({ ...createInput, pharmacy: e.target.value })}
                style={{ padding: "8px", borderRadius: "6px", border: "1px solid var(--gray-a7)", background: "var(--color-panel)" }}
              />
              <input
                placeholder="Drug code"
                value={createInput.drugCode}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setCreateInput({ ...createInput, drugCode: e.target.value })}
                style={{ padding: "8px", borderRadius: "6px", border: "1px solid var(--gray-a7)", background: "var(--color-panel)" }}
              />
              <input
                placeholder="Dosage instructions"
                value={createInput.dosage}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setCreateInput({ ...createInput, dosage: e.target.value })}
                style={{ padding: "8px", borderRadius: "6px", border: "1px solid var(--gray-a7)", background: "var(--color-panel)" }}
              />
              <input
                type="number"
                placeholder="Expires at (ms since epoch)"
                value={createInput.expiresAtMs}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setCreateInput({ ...createInput, expiresAtMs: Number(e.target.value) })}
                style={{ padding: "8px", borderRadius: "6px", border: "1px solid var(--gray-a7)", background: "var(--color-panel)" }}
              />
              <input
                placeholder="Ciphertext hash (hex)"
                value={createInput.ciphertextHash}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setCreateInput({ ...createInput, ciphertextHash: e.target.value })}
                style={{ padding: "8px", borderRadius: "6px", border: "1px solid var(--gray-a7)", background: "var(--color-panel)" }}
              />
              <Button
                size="3"
                onClick={() => actions.createPrescription(createInput)}
                disabled={state.isPending}
              >
                {state.isPending ? (
                  <>
                    <ClipLoader size={16} style={{ marginRight: "8px" }} />
                    Creating...
                  </>
                ) : (
                  "Create Prescription"
                )}
              </Button>
            </Flex>
            <Button
              variant="ghost"
              style={{ marginTop: "0.5rem", alignSelf: "flex-start" }}
              onClick={() => {
                const preset = {
                  patientHash: "patient-hash",
                  pharmacy: currentAccount?.address ?? "",
                  drugCode: "RX-123",
                  dosage: "Take 1 tablet daily",
                  expiresAtMs: Date.now() + 7 * 24 * 60 * 60 * 1000,
                  ciphertextHash: "deadbeef",
                }
                setCreateInput(preset)
              }}
            >
              Prefill sample data
            </Button>
            {state.error && (
              <div style={{ marginTop: "1rem", padding: "1rem", background: "var(--red-a3)", borderRadius: "8px" }}>
                <Text style={{ color: "var(--red-11)" }}>
                  Error: {(state.error as Error)?.message || String(state.error)}
                </Text>
              </div>
            )}
          </div>
        ) : (
          <div>
            {state.isLoading && !data ? (
              <Text>Loading object...</Text>
            ) : state.error ? (
              <div style={{ padding: "1rem", background: "var(--red-a3)", borderRadius: "8px" }}>
                <Text style={{ color: "var(--red-11)", display: "block", marginBottom: "0.5rem" }}>
                  Error loading object
                </Text>
                <Text size="2" style={{ color: "var(--red-11)" }}>
                  {state.error.message || "Object not found or invalid"}
                </Text>
                <Text size="1" style={{ color: "var(--gray-a11)", marginTop: "0.5rem", display: "block" }}>
                  Object ID: {objectId}
                </Text>
                <Button
                  size="2"
                  variant="soft"
                  onClick={actions.clearObject}
                  style={{ marginTop: "1rem" }}
                >
                  Clear & Create New
                </Button>
              </div>
            ) : objectExists && !hasValidData ? (
              <div style={{ padding: "1rem", background: "var(--yellow-a3)", borderRadius: "8px" }}>
                <Text style={{ color: "var(--yellow-11)" }}>
                  Object found but data structure is invalid. Please check the contract structure.
                </Text>
                <Text size="1" style={{ color: "var(--gray-a11)", marginTop: "0.5rem", display: "block" }}>
                  Object ID: {objectId}
                </Text>
              </div>
            ) : data ? (
              <div>
                <div style={{ marginBottom: "1rem", padding: "1rem", background: "var(--gray-a3)", borderRadius: "8px" }}>
                  <Flex justify="between" align="center">
                    <div>
                      <Text size="2" style={{ display: "block", marginBottom: "0.5rem" }}>Status</Text>
                      <Heading size="7" style={{ color: `var(--${statusColor}-11)` }}>{data.status}</Heading>
                    </div>
                    <div>
                      <Text size="1" style={{ color: "var(--gray-a11)" }}>Object ID</Text>
                      <Text size="2" style={{ display: "block", wordBreak: "break-all" }}>{objectId}</Text>
                    </div>
                  </Flex>
                  <Separator my="3" size="4" />
                  <Flex direction="column" gap="2">
                    <Text size="2"><strong>Patient hash:</strong> {data.patientHash}</Text>
                    <Text size="2"><strong>Prescriber:</strong> {data.prescriber}</Text>
                    <Text size="2"><strong>Pharmacy:</strong> {data.pharmacy}</Text>
                    <Text size="2"><strong>Drug code:</strong> {data.drugCode}</Text>
                    <Text size="2"><strong>Dosage:</strong> {data.dosage}</Text>
                    <Text size="2"><strong>Expires at (ms):</strong> {data.expiresAtMs}</Text>
                    <Text size="2"><strong>Ciphertext hash:</strong> {data.ciphertextHash}</Text>
                  </Flex>
                  <Text size="1" style={{ color: "var(--gray-a11)", marginTop: "0.5rem", display: "block" }}>
                    Connected as: {currentAccount?.address}
                  </Text>
                </div>

                <Flex gap="2" style={{ marginBottom: "1rem", flexWrap: "wrap" }}>
                  <Button
                    onClick={() => actions.appendFillEvent(fillInput)}
                    disabled={state.isLoading || state.isPending || !isPharmacy}
                    variant="surface"
                  >
                    {state.isLoading || state.isPending ? (
                      <ClipLoader size={16} />
                    ) : (
                      "Append Fill Event"
                    )}
                  </Button>
                  {isPharmacy && data.status === "Active" && (
                    <Button
                      onClick={() => actions.markDispensed(fillInput)}
                      disabled={state.isLoading || state.isPending}
                    >
                      {state.isLoading || state.isPending ? (
                        <ClipLoader size={16} />
                      ) : (
                        "Mark Dispensed"
                      )}
                    </Button>
                  )}
                  {isPrescriber && data.status === "Active" && (
                    <Button
                      color="red"
                      onClick={actions.revoke}
                      disabled={state.isLoading || state.isPending}
                    >
                      {state.isLoading || state.isPending ? (
                        <ClipLoader size={16} />
                      ) : (
                        "Revoke"
                      )}
                    </Button>
                  )}
                </Flex>

                <div style={{ marginBottom: "1rem", padding: "1rem", background: "var(--gray-a3)", borderRadius: "8px" }}>
                  <Heading size="4" style={{ marginBottom: "0.5rem" }}>Fill input</Heading>
                  <Flex direction="column" gap="2">
                    <input
                      type="number"
                      value={fillInput.timestampMs}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => setFillInput({ ...fillInput, timestampMs: Number(e.target.value) })}
                      placeholder="Timestamp (ms)"
                      style={{ padding: "8px", borderRadius: "6px", border: "1px solid var(--gray-a7)", background: "var(--color-panel)" }}
                    />
                    <input
                      type="number"
                      value={fillInput.quantity}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => setFillInput({ ...fillInput, quantity: Number(e.target.value) })}
                      placeholder="Quantity"
                      style={{ padding: "8px", borderRadius: "6px", border: "1px solid var(--gray-a7)", background: "var(--color-panel)" }}
                    />
                    <input
                      value={fillInput.note}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => setFillInput({ ...fillInput, note: e.target.value })}
                      placeholder="Note"
                      style={{ padding: "8px", borderRadius: "6px", border: "1px solid var(--gray-a7)", background: "var(--color-panel)" }}
                    />
                  </Flex>
                </div>

                <div style={{ padding: "1rem", background: "var(--gray-a3)", borderRadius: "8px" }}>
                  <Heading size="4" style={{ marginBottom: "0.5rem" }}>Fill history</Heading>
                  {data.fills.length === 0 ? (
                    <Text size="2">No fill events yet.</Text>
                  ) : (
                    <Table.Root variant="surface">
                      <Table.Header>
                        <Table.Row>
                          <Table.ColumnHeaderCell>Timestamp (ms)</Table.ColumnHeaderCell>
                          <Table.ColumnHeaderCell>Quantity</Table.ColumnHeaderCell>
                          <Table.ColumnHeaderCell>Note</Table.ColumnHeaderCell>
                          <Table.ColumnHeaderCell>Pharmacy</Table.ColumnHeaderCell>
                        </Table.Row>
                      </Table.Header>
                      <Table.Body>
                        {data.fills.map((fill, idx) => (
                          <Table.Row key={`${fill.timestampMs}-${idx}`}>
                            <Table.Cell>{fill.timestampMs}</Table.Cell>
                            <Table.Cell>{fill.quantity}</Table.Cell>
                            <Table.Cell>{fill.note}</Table.Cell>
                            <Table.Cell style={{ maxWidth: "220px", wordBreak: "break-all" }}>{fill.pharmacy}</Table.Cell>
                          </Table.Row>
                        ))}
                      </Table.Body>
                    </Table.Root>
                  )}
                </div>

                {state.hash && (
                  <div style={{ marginTop: "1rem", padding: "1rem", background: "var(--gray-a3)", borderRadius: "8px" }}>
                    <Text size="1" style={{ display: "block", marginBottom: "0.5rem" }}>Transaction Hash</Text>
                    <Text size="2" style={{ fontFamily: "monospace", wordBreak: "break-all" }}>{state.hash}</Text>
                    {state.isConfirmed && (
                      <Text size="2" style={{ color: "green", marginTop: "0.5rem", display: "block" }}>
                        Transaction confirmed!
                      </Text>
                    )}
                  </div>
                )}

                {state.error && (
                  <div style={{ marginTop: "1rem", padding: "1rem", background: "var(--red-a3)", borderRadius: "8px" }}>
                    <Text style={{ color: "var(--red-11)" }}>
                      Error: {(state.error as Error)?.message || String(state.error)}
                    </Text>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ padding: "1rem", background: "var(--yellow-a3)", borderRadius: "8px" }}>
                <Text style={{ color: "var(--yellow-11)" }}>Object not found</Text>
                <Text size="1" style={{ color: "var(--gray-a11)", marginTop: "0.5rem", display: "block" }}>
                  Object ID: {objectId}
                </Text>
                <Button
                  size="2"
                  variant="soft"
                  onClick={actions.clearObject}
                  style={{ marginTop: "1rem" }}
                >
                  Clear & Create New
                </Button>
              </div>
            )}
          </div>
        )}
      </Container>
    </div>
  )
}

export default SampleIntegration
