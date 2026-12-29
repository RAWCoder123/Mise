# Soft-seq ready cut: unsupported inventory correction source allowlist

Date: 2026-12-26 20:00Z  
Alone-OK / main tip superseded: **#1555** (ready re-cut of draft **#1272**)  
Soft-seq ready PR branch: `cursor/mise-correction-source-allowlist-soft-seq-ready`  
Stacked on tip **#1842** @ `e7cae2fd` (`cursor/mise-transfer-location-evidence-soft-seq-ready`)

## Change

Cherry-pick of `f6874a7a` onto tip #1842:

- Domain rejects `correction` ledger rows whose `source` is not exactly
  `operator_correction` (`unsupported_correction_source`).
- Additive BEFORE INSERT trigger enforces the same exact message on every write
  path without redeclaring `record_inventory_event`.
- Transport maps hosted `22023` “correction source” ahead of the generic
  evidence matcher so the device outbox settles terminally.
- Migration renamed `20261125270000` → `20261210880000` past tip transfer
  location evidence `20261210870000`.
- Tip ledger fixtures stamped `operator_correction` where Alone-OK tip guards
  must still fire after the source allowlist: oversized quantity, zero-quantity
  loop, future-dated loop, and far-past loop.
- Dedicated non-correction waste acceptance stamps tip allowlisted
  `reasonCode: spoilage` so waste-reason evidence does not reject first.

## Soft contested / Alone-OK

- Tip already has companion inventory_events BEFORE INSERT tips (receipt
  source, waste reason, transfer location, count-session source, etc.). This tip
  adds an orthogonal correction-source trigger only.
- Contested with sibling source allowlists (#1554 operator_*, #1553 transfer
  source, #1541 stockout reason, #1538–#1536 slug/size) after those land without
  soft-seq stamps — soft-seq here keeps Alone-OK with tip #1842.
- Tip correction supersede-target fixtures already stamp `operator_correction`.

## Verification plan (from source, not from a run)

- TS `assert.*` call sites in `tests/unsupportedInventoryCorrectionSource.test.ts`
  plus stamped ledger fixtures covered by focused suite.
- pgTAP plan from assertion call sites in
  `unsupported_inventory_correction_source.test.sql`: **8**.

## Classification

Controlled pilot integrity hardening. Does not change App Store / founder blockers.
Supersedes #1555 when this soft-seq PR merges; do not also merge #1555.
