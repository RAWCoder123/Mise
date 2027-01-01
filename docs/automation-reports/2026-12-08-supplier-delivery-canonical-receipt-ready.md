# Supplier delivery canonical receipt quantities — ready cut 2026-12-08

## Gap

Receive lines are purchase-unit amounts (recommendation / `inventory_items.unit`),
but hosted `record_supplier_delivery_mise_003b_name_base` posted them as
canonical ledger quantities. Projection then divides by
`canonical_quantity_per_unit`, so a 24 lb receive on a lbs→g item added
~0.05 lb of on-hand instead of 24 lb.

## Change

Ready re-cut of draft **#1247** (supersedes draft #392) onto `origin/main`
`78da7376` with forward-dated migration
`20261208000000_supplier_delivery_canonical_receipt_quantity.sql` after the
forged `approve_count_session` ready-cut timestamp (`20261207230000`).

- Domain helper `purchaseUnitsToCanonicalQuantity`
- Additive migration replaces `record_supplier_delivery_mise_003b_name_base` so
  net purchase units are multiplied by the receive-target item’s verified
  `canonical_quantity_per_unit` before the ledger write
- `supplier_delivery_items` remain purchase-unit evidence; ledger metadata
  records `purchaseUnitQuantity` and `canonicalQuantityPerUnit`
- Demo receive writes converted `supplier_delivery` ledger receipts when units
  are verified

## Alone-OK scout

- Alone-OK on current main relative to #1594 (stamp uses BEFORE INSERT trigger,
  does not redeclare the receive base)
- Soft-overlap `demoRepository.ts` with #1593/#1594/#1558 receipt stack — soft
  sequential preferred
- Soft-overlap with #1608/#1609 quantity magnitude/scale bounds (canonical
  grams can exceed purchase-unit ceilings after conversion) — alone-OK now;
  sequential preferred when both merge
- Avoided contested receive discrepancy #670 and durable order-line receive
  #1108/#1109/#1111

## Out of scope

- Historical under-converted receipt backfill
- Receive discrepancy UI (#670)
- Order-line receive stack (#1108/#1109)

## Verification plan

- `npm run typecheck`
- focused `tests/supplierDeliveryCanonical.test.ts` (30 assertion call sites
  counted from source)
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
