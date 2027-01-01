# Soft-seq ready: purchase line browse UI (2026-12-19 01:00Z)

Ready soft-seq cut of alone-OK **#1561** (and draft **#1238**) onto tip **#1728**.

## Stack

- Soft-seq base tip: **#1728** `cursor/mise-unmatched-credit-findings-soft-seq-ready` @ `cbb70890`
- Ready branch: `cursor/mise-purchase-line-browse-soft-seq-ready`
- Supersedes: alone-OK **#1561** and draft **#1238** (do not also merge those; close when this merges)

## Change

- More hub row → `/more/purchase-lines`
- Read-only screen loads existing `fetchPurchaseLineNetByItem`, `fetchPurchaseLineHistory`, and `fetchSuppliers` with restaurant-scoped hub fail-closed readiness
- Presentation helpers sort unmatched credits first and newest history first
- EN / ES / zh-Hans copy
- Route + layout smoke coverage for `/more/purchase-lines`

## Recon

- Cherry-pick of `85b7907b` + `3f07eb46` onto tip `#1728` auto-merged with no conflicts (`i18n/catalog.ts` auto-merged)
- No migration
- Orthogonal to tip unmatched-credit Daily Brief findings (#1728) and delivery/receipt/ledger stack through #1727; does not change purchase authority, netting rules, or ingestion

## Verification

- Assertion call sites counted from source (`assert.` in `tests/purchaseLinesPresentation.test.ts`): **16**
- `npm run typecheck` — passed
- focused `tests/purchaseLinesPresentation.test.ts` — 3/3
- `npm test` — 891 pass / 0 fail / 0 cancelled
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Paths

- `app/(tabs)/more.tsx`
- `app/more/purchase-lines.tsx`
- `i18n/catalog.ts`
- `scripts/mobile-layout-smoke.mjs`
- `scripts/mobile-route-smoke.mjs`
- `services/presentation/purchaseLinesPresentation.ts`
- `tests/purchaseLinesPresentation.test.ts`
- `docs/automation-reports/2026-11-10-purchase-line-browse.md`
- `docs/automation-reports/2026-12-19-purchase-line-browse-soft-seq-ready.md`
