# Soft-seq ready cut: unsupported inventory transfer sources

Date: 2026-12-26 22:00Z  
Alone-OK / main tip superseded: **#1553** (ready re-cut of draft **#1269**)  
Soft-seq ready PR branch: `cursor/mise-transfer-source-allowlist-soft-seq-ready`  
Stacked on tip **#1844** @ `ec803357` (`cursor/mise-operator-source-event-match-soft-seq-ready`)

## Change

Cherry-pick of `050f0b1d` onto tip #1844:

- Domain rejects transfer ledger sources that are not exactly
  `transfer_inventory` (`unsupported_transfer_source`), including case
  variants and `operator_transfer` (exact `operator_${eventType}` match, so tip
  mismatched-operator does not claim it first).
- Additive BEFORE INSERT trigger enforces the same exact message on every write
  path without redeclaring `record_inventory_event`.
- Transport maps hosted `22023` “transfer source” ahead of tip transfer-location
  matchers and the generic evidence matcher so the device outbox settles
  terminally.
- Migration renamed `20261125220000` → `20261210900000` past tip mismatched
  operator source guard `20261210890000`.
- Domain transfer allowlist is evaluated after tip mismatched-operator +
  receipt/correction allowlists.
- Soft-seq recon stamps tip transfer-location evidence (distinct UUID from/to
  ids) and quantity 0 on dedicated TS/pgTAP transfer fixtures so tip
  `enforce_transfer_event_invariants` and transfer-location triggers do not
  claim forged paths before this allowlist.
- Dedicated waste accept stamps tip allowlisted `reasonCode: spoilage`.

## Soft contested / Alone-OK

- Tip already has companion inventory_events BEFORE INSERT tips (receipt
  source, correction source, mismatched operator_*, waste reason, transfer
  location, count-session source, etc.). This tip adds an orthogonal transfer
  source allowlist trigger only.
- Contested with sibling source allowlists (#1541 stockout reason,
  #1538–#1536 slug/size, #1547/#1546 usage/adjustment) after those land without
  soft-seq stamps — soft-seq here keeps Alone-OK with tip #1844.
- Non-transfer labels remain unconstrained by this guard.

## Verification plan (from source, not from a run)

- TS `assert.*` call sites in `tests/unsupportedInventoryTransferSource.test.ts`:
  **29**.
- pgTAP plan from assertion call sites in
  `unsupported_inventory_transfer_source.test.sql`: **8**.

## Classification

Controlled pilot integrity hardening. Does not change App Store / founder blockers.
Supersedes #1553 when this soft-seq PR merges; do not also merge #1553.
