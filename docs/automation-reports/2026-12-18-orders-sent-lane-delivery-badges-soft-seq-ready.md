# Soft-seq ready: Orders sent/history delivery badges (2026-12-18 22:00Z)

Ready soft-seq cut of alone-OK **#1571** (and draft **#288**) onto tip **#1724**.

## Stack

- Soft-seq base tip: **#1724** `cursor/mise-operator-receipt-supplier-attribution-soft-seq-ready` @ `af4ee53a`
- Ready branch: `cursor/mise-orders-sent-lane-delivery-badges-soft-seq-ready`
- Supersedes: alone-OK **#1571** and draft **#288** (do not also merge those; close when this merges)

## Change

- Domain: `indexLatestSupplierOrderDeliveryEvidence` + `supplierOrderLaneDeliveryAttentionStatus` (tenant-scoped; cross-restaurant fails closed)
- Application: read-only `fetchLatestSupplierOrderDeliveryEvidence`
- Orders hub loads evidence with lanes; Sent badge prefers attention count; History gains count badge
- `SupplierDraftCard` shows Partial / Discrepancy / Failed + attention line copy (EN/ES/zh-Hans)
- Restaurant switch clears delivery evidence

## Recon

- Cherry-pick of `28f4bc66` onto tip `#1724` auto-merged `i18n/catalog.ts` and `tests/ordersUi.test.ts`
- No migration; no tip receipt/ledger contract changes
- Orthogonal to contested receive stacks (#670/#1108–#1109)

## Verification

- Assertion call sites counted from source: lane index tests **7**; Orders UI pin **14**
- `npm run typecheck`
- focused `tests/supplierReliability.test.ts` + `tests/ordersUi.test.ts` — 17/17
- `npm test` — 877 total / 870 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` + `security:backend`
- `npm run design:static`

## Paths

- `services/domain/supplierReliability.ts`
- `services/application/orders.ts`
- `components/SupplierDraftCard.tsx`
- `app/(tabs)/orders.tsx`
- `i18n/catalog.ts`
- `tests/supplierReliability.test.ts`
- `tests/ordersUi.test.ts`
- `docs/automation-reports/2026-08-30-orders-sent-lane-delivery-badges.md`
- `docs/automation-reports/2026-12-18-orders-sent-lane-delivery-badges-soft-seq-ready.md`
