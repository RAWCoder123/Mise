# Soft-seq: supplier delivery canonical receipt quantities

- Date: 2026-12-27 04:00Z
- Alone-OK / main tip superseded: **#1620** (ready re-cut of draft **#1247** / **#392**)
- Soft-seq ready branch: `cursor/mise-supplier-delivery-canonical-receipt-soft-seq-ready`
- Stacked on tip **#1850** @ `150dc0a1`

## Soft-seq stamps

- Cherry-pick of `fe5ebcb6` with conflict resolution in `supplierDelivery.ts` / `demoRepository.ts`
  - Keep tip putaway `resolveDeliveryLineStorageLocationId` + line `storageLocationId`
  - Merge purchase-unit / canonicalUnit documentation from #1620
  - Demo Mark Received writes converted ledger receipts, stamps tip `metadata.supplier_id`, and keeps `applyDemoReceiveLocationPutaway`
  - Demo delivery ids are bare UUIDs so tip `invalid_supplier_delivery_reference` provenance accepts `source_reference`
- Migration `20261208000000` → `20261210960000_supplier_delivery_canonical_receipt_quantity.sql` past tip reason-code slug `20261210950000`
- Tip stamp `20261210970000_supplier_delivery_putaway_purchase_unit_quantity.sql`: putaway wrapper applies purchase-unit net (no `/ canonical_quantity_per_unit`) so station balances match corrected native on-hand after ledger conversion

## Alone-OK / soft contested

- Alone-OK vs tip verified_by BEFORE INSERT (`20261210690000`) — does not redeclare receive base
- Soft-overlap tip putaway wrapper — stamped in `20261210970000`
- Soft-overlap tip quantity scale bounds — TS helper and SQL `round(..., 6)` so IEEE/numeric dust cannot fail tip scale ≤ 6
- Soft-overlap quantity magnitude bounds (#1608/#1609) — sequential preferred when those merge
- Avoided contested receive #670/#1108/#1109

## Verification

- `npm run typecheck` — passed
- focused `tests/supplierDeliveryCanonical.test.ts` — 6/6 passed
- related delivery/putaway/provenance suites — 26/26 passed
- `npm test` — 1409 total / 1402 pass / 0 fail / 7 cancelled (inherited)
- `npm run security:static` / `security:backend` / `design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **35**

## Supersedes

Close **#1620** / **#1247** / **#392** when this merges. Do not also merge #1620; this branch already includes tip #1850…#1690.

Suggested merge order: … → **#1850** → **this PR**.
