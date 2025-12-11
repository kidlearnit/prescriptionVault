// Copyright (c) Mysten Labs, Inc.
// Modifications Copyright (c) 2024 IOTA Stiftung
// SPDX-License-Identifier: Apache-2.0

/// Prescription Vault shared object.
///
/// Core responsibilities:
/// - Store prescription metadata (patient hash, prescriber, pharmacy, drug code, dosage, expiry, ciphertext hash).
/// - Allow prescribers to revoke.
/// - Allow pharmacies to mark as dispensed and to append fill events.
module prescriptionvault::contract {
    use std::vector;
    // IOTA framework base address is 0x2 (same layout as Sui framework)
    use 0x2::object::{Self, UID};
    use 0x2::tx_context::{Self, TxContext};
    use 0x2::transfer;

    /// Status values
    const STATUS_ACTIVE: u8 = 1;
    const STATUS_REVOKED: u8 = 2;
    const STATUS_DISPENSED: u8 = 3;

    /// A single fill event entry.
    public struct FillEvent has copy, drop, store {
        timestamp_ms: u64,
        quantity: u64,
        note: vector<u8>,
        pharmacy: address,
    }

    /// Shared prescription object.
    public struct PrescriptionVault has key {
        id: UID,
        patient_hash: vector<u8>,
        prescriber: address,
        pharmacy: address,
        drug_code: vector<u8>,
        dosage: vector<u8>,
        expires_at_ms: u64,
        status: u8,
        ciphertext_hash: vector<u8>,
        fills: vector<FillEvent>,
    }

    /// Create and share a new prescription.
    /// `patient_hash` and `ciphertext_hash` are stored as raw bytes (e.g. hex-decoded).
    /// `pharmacy` is the address allowed to dispense/append fill events.
    public fun create(
        patient_hash: vector<u8>,
        pharmacy: address,
        drug_code: vector<u8>,
        dosage: vector<u8>,
        expires_at_ms: u64,
        ciphertext_hash: vector<u8>,
        ctx: &mut TxContext,
    ) {
        let prescriber = ctx.sender();

        transfer::share_object(PrescriptionVault {
            id: object::new(ctx),
            patient_hash,
            prescriber,
            pharmacy,
            drug_code,
            dosage,
            expires_at_ms,
            status: STATUS_ACTIVE,
            ciphertext_hash,
            fills: vector::empty<FillEvent>(),
        });
    }

    /// Revoke an active prescription (prescriber only).
    public fun revoke(prescription: &mut PrescriptionVault, ctx: &TxContext) {
        assert!(ctx.sender() == prescription.prescriber, 0);
        assert!(prescription.status == STATUS_ACTIVE, 1);
        prescription.status = STATUS_REVOKED;
    }

    /// Mark the prescription as dispensed (pharmacy only) and append a fill event.
    public fun mark_dispensed(
        prescription: &mut PrescriptionVault,
        timestamp_ms: u64,
        quantity: u64,
        note: vector<u8>,
        ctx: &TxContext,
    ) {
        assert!(ctx.sender() == prescription.pharmacy, 2);
        assert!(prescription.status == STATUS_ACTIVE, 3);
        prescription.status = STATUS_DISPENSED;
        push_fill(prescription, timestamp_ms, quantity, note, ctx.sender());
    }

    /// Append an additional fill event (pharmacy only).
    public fun append_fill_event(
        prescription: &mut PrescriptionVault,
        timestamp_ms: u64,
        quantity: u64,
        note: vector<u8>,
        ctx: &TxContext,
    ) {
        assert!(ctx.sender() == prescription.pharmacy, 4);
        assert!(prescription.status != STATUS_REVOKED, 5);
        push_fill(prescription, timestamp_ms, quantity, note, ctx.sender());
    }

    fun push_fill(
        prescription: &mut PrescriptionVault,
        timestamp_ms: u64,
        quantity: u64,
        note: vector<u8>,
        pharmacy: address,
    ) {
        let event = FillEvent { timestamp_ms, quantity, note, pharmacy };
        vector::push_back(&mut prescription.fills, event);
    }
}

