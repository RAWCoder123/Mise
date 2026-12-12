# Waste reason categories soft-seq ready (2026-12-11)

- Draft tip: #1098 (`cursor/mise-waste-reason-categories-main-rebase` @ `4c28179c`)
  - Supersedes older draft #301 on the pre-rebase tip
- Ready branch: `cursor/mise-waste-reason-categories-soft-seq-ready`
- Soft-seq base: #1704 (`cursor/mise-staff-inventory-waste-soft-seq-ready`)
- Supersedes: draft #1098 and #301 (do not also merge those drafts; close when
  this ready PR merges)

## Why

Operators could only leave free-text waste notes, so Waste hub and Daily Report
could not learn spoilage vs prep trim. Bounded reason categories close that
restaurant-learning gap without inventing ledger RPCs. Complements alone-OK
ledger evidence #1540 (DB allowlist) with the operator picker and analysis UI.

## Recon against tip #1704

- Keep tip station put-away / waste-from-station pickers and staff-waste-only
  gating on inventory detail
- Keep tip type imports (`InventoryLocationBalance`, `StorageLocation`) and merge
  waste-reason imports additively
- Queue waste with both `reasonCode` and tip `storageLocationId`
- Catalog merges tip station copy with EN/ES/zh-Hans waste-reason keys
- Relative `recentEffectiveAt()` fixtures in `tests/wasteReasonCodes.test.ts` so
  tip far-past lookback stays green

## Verification

- `npm run typecheck`
- `npm test` — 756 pass / 0 fail / 7 cancelled (inherited harness timeouts)
- `npm run security:static`
- `npm run security:backend`

## Orthogonal / do not also merge

- Alone-OK #1540 waste reason evidence (DB) — complementary, not superseded
- Draft #262 waste record deeplink — still draft-only; soft-seq next onto this tip
- Contested receive #670 / #1108–#1109
