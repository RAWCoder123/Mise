# Soft-seq: MISE-004B pattern advisory quantity (2026-12-31)

## Summary

Soft-seq ready cut of draft **#1249** / historical tip **#200** onto tip **#1954**
(`cursor/mise-recipes-draft-preserve-soft-seq-ready` @ `9ea28aa5`).

Established MISE-004A purchase-decision patterns may advise recommendation
*quantity* only. Approve/dismiss/send authority, Orders quantity inputs, and
dismissal suppression stay unchanged.

## Soft contested

Keep tip soft-refresh fail-closed stack (Inventory/Insights/Orders/Settings/
Gmail/POS), inventory count/detail draft preserve, Recipes draft preserve,
pilot readiness gates, tip-stack CTS pins, staff-waste tip + count hubReady
gates, tip unlink + POS depletion diagnostics, MOQ / safety-stock / delivery-
schedule recommendation triggers.

## Migration remap

Draft timestamp `20260827060000` would be overwritten by tip’s later
`fetch_operational_planning_snapshot` rewrite
(`20261110190000_supplier_delivery_schedule.sql`). Soft-seq remaps to
`20261211830000_mise_004b_pattern_advisory_quantity.sql` after tip tip
`20261211820000_pos_planning_sync_state.sql`, preserving tip
`supplierSchedules` and adding `purchaseDecisionPatterns`.

## Paths

- `services/domain/purchaseDecisionMemory.ts`
- `services/domain/operationalSignals.ts`
- `services/domain/miseDomain.ts`
- `services/demo/demoWorkflows.ts`
- `supabase/migrations/20261211830000_mise_004b_pattern_advisory_quantity.sql`
- `tests/purchaseDecisionMemoryAdvisoryQuantity.test.ts`
- `tests/purchaseDecisionMemoryBoundary.test.ts`
- `docs/implementation/MISE_004B_PATTERN_ADVISORY_QUANTITY.md`
- `docs/implementation/MISE_004A_PURCHASE_DECISION_MEMORY.md`
- `docs/implementation/STATE.md`
- `docs/pilot/FIRST_RESTAURANT_GAP_AUDIT.md`

## Verification

- `npm run typecheck`
- focused invent pins: 11/11
  (`purchaseDecisionMemoryAdvisoryQuantity` + `purchaseDecisionMemoryBoundary`)
- advisory assert call sites from source: **18**
- `npm test`: **1933/1933** (tip #1954 recorded 1927; +6)
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`

## Supersedes

Draft **#1249**, historical **#200**. Do not also merge those when this ready
PR merges.

## Suggested merge

… → **#1954** → this PR. Close #1249/#200 when it merges; do not also merge
those drafts.
