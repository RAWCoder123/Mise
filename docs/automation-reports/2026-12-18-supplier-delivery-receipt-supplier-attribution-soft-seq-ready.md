# Supplier delivery receipt durable supplier attribution soft-seq ready cut

Date: 2026-12-18  
Branch: `cursor/mise-supplier-delivery-supplier-attribution-soft-seq-ready`  
Soft-seq base: tip **#1722** (`cursor/mise-delivery-history-source-labels-soft-seq-ready` @ `4bcf4cb7`)  
Supersedes: alone-OK **#1594** (and draft **#1243** when that is still open)

## Gap

Order-path Mark Received receipts (`source = supplier_delivery`) carried free-text
`supplierName` but not the supplier order's durable `supplier_id`. Purchasing and
learning could not attribute those receipts after a supplier rename without
inventing identity from display text. Tip **#1722** labels history by write path
but still does not stamp durable supplier identity on the ledger row.

## Change

- Domain: `services/domain/supplierDeliveryReceiptAttribution.ts` stamps/validates
  attribution from `supplier_orders.supplier_id` and soft-reads
  `metadata.supplier_id`
- Reuses tip `SUPPLIER_DELIVERY_RECEIPT_SOURCE` (no parallel constant)
- Additive BEFORE INSERT tip
  `private.stamp_supplier_delivery_receipt_supplier_attribution` — does not
  redeclare `record_inventory_event` / `record_supplier_delivery`
- Migration renamed to
  `20261110250000_supplier_delivery_receipt_supplier_attribution.sql`
  (alone-OK `20261110210000`; tip tip is `20261110240000`)
- Demo `recordSupplierOrderDelivery` requires order `supplier_id` and stamps it
  on the delivery audit metadata
- Tip provenance + unsupported-receipt pgTAP fixtures that accept
  `supplier_delivery` now include `supplierOrderId` so the stamper can bind
- pgTAP plan=5 from assertion call sites

## Soft-seq recon

Kept tip stack through #1722 (receipt allowlist, forged supplier_delivery
provenance, expiration dating, waste reason evidence, future-dated rejection,
delivery history source labels, etc.). Reused tip
`SUPPLIER_DELIVERY_RECEIPT_SOURCE`. Did not wrap contested receive RPCs. Did not
touch contested order-receive stacks (#670 / #1108 / #1109). Ad-hoc
`operator_receipt` attribution remains out of scope (#1593).

## Verification

- `npm run typecheck` — passed
- focused: `tests/supplierDeliveryReceiptAttribution.test.ts` +
  `tests/supplierDeliveryReceiptAttributionMigration.test.ts` — 8/8
- Assertion call sites counted from source: **52**
- `npm test` — 864 total / 857 pass / 0 fail / 7 cancelled (inherited
  recalculationCycles withTimeout)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed
- Docker pgTAP source at
  `supabase/tests/database/supplier_delivery_receipt_supplier_attribution.test.sql`
  (plan=5 from assertion call sites)
