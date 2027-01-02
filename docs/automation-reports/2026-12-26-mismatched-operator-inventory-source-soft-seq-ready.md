# Soft-seq ready cut: mismatched operator_* inventory sources

Date: 2026-12-26 21:00Z  
Alone-OK / main tip superseded: **#1554** (ready re-cut of draft **#1264**)  
Soft-seq ready PR branch: `cursor/mise-operator-source-event-match-soft-seq-ready`  
Stacked on tip **#1843** @ `0f50bfd6` (`cursor/mise-correction-source-allowlist-soft-seq-ready`)

## Change

Cherry-pick of `cbbdd8ef` onto tip #1843:

- Domain rejects `operator_*` ledger sources that are not exactly
  `operator_<event_type>` (`mismatched_operator_source`), including case
  variants.
- Additive BEFORE INSERT trigger enforces the same exact message on every write
  path without redeclaring `record_inventory_event`.
- Transport maps hosted `22023` “operator source must match” ahead of the
  generic evidence matcher so the device outbox settles terminally.
- Migration renamed `20261125170000` → `20261210890000` past tip correction
  source allowlist `20261210880000`.
- Domain mismatched check is evaluated before tip receipt/correction
  allowlists so cross-typed `operator_*` labels settle as
  `mismatched_operator_source` rather than `unsupported_*_source`.
- Tip ledger fixtures stamp matching `operator_<event_type>` where Alone-OK tip
  guards must still fire after the match check: zero-quantity loop, stockout
  accept, usage projection, and adjustment scale reject.
- Tip correction/receipt allowlist suites expect `mismatched_operator_source`
  for case-variant and cross-typed `operator_*` forgeries; non-operator
  forgeries still hit the allowlists.
- Dedicated waste accept stamps tip allowlisted `reasonCode: spoilage` so
  waste-reason evidence does not reject first.

## Soft contested / Alone-OK

- Tip already has companion inventory_events BEFORE INSERT tips (receipt
  source, correction source, waste reason, transfer location, count-session
  source, etc.). This tip adds an orthogonal operator_* match trigger only.
- Contested with sibling source allowlists (#1553 transfer source, #1541
  stockout reason, #1538–#1536 slug/size) after those land without soft-seq
  stamps — soft-seq here keeps Alone-OK with tip #1843.
- Non-operator labels (`supplier_delivery`, `approve_count_session`,
  `transfer_inventory`, `receiving`) remain unconstrained by this guard.

## Verification plan (from source, not from a run)

- TS `assert.*` call sites in `tests/mismatchedOperatorInventorySource.test.ts`:
  **27**.
- pgTAP plan from assertion call sites in
  `mismatched_operator_inventory_source.test.sql`: **8**.

## Classification

Controlled pilot integrity hardening. Does not change App Store / founder blockers.
Supersedes #1554 when this soft-seq PR merges; do not also merge #1554.
