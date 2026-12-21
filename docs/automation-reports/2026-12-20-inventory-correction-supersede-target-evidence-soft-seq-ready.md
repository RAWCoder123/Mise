# Soft-seq ready: inventory correction supersede target evidence (2026-12-20)

## Summary

Soft-seq ready-cut of alone-OK **#1557** (Fail closed forged inventory
correction supersede targets; draft **#1291**) onto tip **#1758**
(`cursor/mise-bound-inventory-quantity-scale-soft-seq-ready` @ `c6ab39fe`).

Ready branch HEAD is the tip of
`cursor/mise-inventory-correction-supersede-target-evidence-soft-seq-ready`.

## Change

- Domain helper `validateInventoryCorrectionSupersedeTargetEvidence` with
  `supersede_target_*` rejection codes (structural audit evidence; domain
  `acceptInventoryEvent` already rejects mismatched targets as
  `superseded_event_not_found`)
- Additive migration
  `20261126190000_inventory_correction_supersede_target_evidence.sql`
  (BEFORE INSERT trigger; no CHECK — cross-row identity)
- Dedicated pgTAP plan **10** derived from source assertion call sites
- Does not rewrite `record_inventory_event`

## Soft-seq recon

Cherry-picked `ebaa188847bb4d0264c1c2f213d8cc1aeb4e8b30` onto tip #1758.
Clean apply — no conflicts with tip lookback / zero / future / waste /
session / noop-stockout / magnitude / scale guards. Additive migration
timestamp `20261126190000` sorts after tip scale `20261111130000`.

## Supersedes

- Alone-OK ready **#1557**
  (`cursor/mise-inventory-correction-supersede-target-evidence-ready`)
- Draft **#1291**
  (`cursor/mise-inventory-correction-supersede-target-evidence-main`)

Do not also merge those once this soft-seq PR merges.

## Verification

- `npm run typecheck`
- Focused: inventoryCorrectionSupersedeTargetEvidence — 9/9
- pgTAP assertion call sites counted from source: **10** (matches `select plan(10)`)
- `npm test` — 998 total / 991 pass / 0 fail / 7 cancelled (inherited)
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
