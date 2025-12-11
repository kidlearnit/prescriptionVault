# Prescription Vault dApp
On-chain prescription management on IOTA (Move) with a modern Next.js frontend. The app demonstrates full-stack integration: a Move smart contract (shared object), React UI, and deployment tooling.

## Table of Contents
- Introduction
- Key Features
- Techniques & Architecture
- Technologies Used
- Project Structure
- Installation & Setup
  - Prerequisites
  - 1. Smart Contract Deployment
  - 2. Frontend Setup
- Configuration
- Smart Contract API
- Contribution
- License

## Introduction
This dApp stores prescriptions as shared objects on the IOTA network. Prescribers can create and revoke; pharmacies can mark dispensed and append fill events; anyone can read the shared object.

## Key Features
- On-chain prescription shared object with structured fields (patient hash, prescriber, pharmacy, drug code, dosage, expiry, ciphertext hash, fill history).
- Role-based actions: prescriber revoke; pharmacy dispense and append fill events.
- Status tracking (active, revoked, dispensed) and auditable fill history.
- Ready-made React UI with wallet connect, create/revoke/dispense/fill flows, and transaction status.

## Techniques & Architecture
- Resource-oriented design (Move): `PrescriptionVault` enforces roles and prevents unauthorized state changes.
- Shared object pattern: prescriptions are globally readable while role actions are permissioned.
- React + dApp Kit: contract calls, wallet integration, and data fetching via `useIotaClientQuery`.
- Radix UI primitives (and light styling) for an accessible UI.

## Technologies Used
- IOTA Move (smart contract)
- Next.js + React + TypeScript
- @iota/dapp-kit
- @radix-ui/themes

## Project Structure
```
├── app/              # Next.js app directory
├── components/       # React components (UI)
├── hooks/            # Contract integration logic
├── lib/              # Network & package config
└── contract/         # Move contracts (prescriptionvault)
```

## Installation & Setup

### Prerequisites
- Node.js v18+
- IOTA CLI
- IOTA wallet (browser extension) connected to testnet

### 1. Smart Contract Deployment
```bash
cd contract/prescriptionvault
iota move build
# Or use the wrapper script from project root:
# npm run iota-deploy
# After publish, copy the Package ID from the output.
```

### 2. Frontend Setup
```bash
cd <project-root>
npm install --legacy-peer-deps
npm run dev
```

## Configuration
Update `lib/config.ts` with the Package ID you published (testnet):
```ts
export const TESTNET_PACKAGE_ID = "0xc925208bc43148316e247ee6deaa00b04813da950cd90d52fb726c3d0687b8b2";
```
The app also has a fallback `DEFAULT_PACKAGE_ID` inside `hooks/useContract.ts`—keep it in sync with your deployed package.

<img width="1574" height="931" alt="image" src="https://github.com/user-attachments/assets/cbc73a3d-5f76-4206-b7c9-6ce1cbd7842c" />

## Smart Contract API
- `create(patient_hash, pharmacy, drug_code, dosage, expires_at_ms, ciphertext_hash, ctx)`
  - Creates and shares a `PrescriptionVault`; prescriber = sender.
- `revoke(prescription, ctx)`
  - Prescriber-only; sets status to revoked.
- `mark_dispensed(prescription, timestamp_ms, quantity, note, ctx)`
  - Pharmacy-only; sets status to dispensed and records a fill event.
- `append_fill_event(prescription, timestamp_ms, quantity, note, ctx)`
  - Pharmacy-only; appends an additional fill event (not allowed if revoked).

## Contribution
1) Fork the repo.  
2) Create a feature branch (`git checkout -b feature/your-feature`).  
3) Commit and push (`git commit -m "Add feature"`).  
4) Open a Pull Request.

## License
MIT

