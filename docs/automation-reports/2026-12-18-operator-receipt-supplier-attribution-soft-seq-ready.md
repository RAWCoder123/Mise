# Operator receipt durable supplier attribution soft-seq ready cut

Date: 2026-12-18  
Branch: `cursor/mise-operator-receipt-supplier-attribution-soft-seq-ready`  
Soft-seq base: tip **#1723** (`cursor/mise-supplier-delivery-supplier-attribution-soft-seq-ready` @ `0811600f`)  
Supersedes: alone-OK **#1593** (and draft **#1241** when that is still open)

## Gap

Ad-hoc Log Delivery / Inventory-detail receives (`source = operator_receipt`) did
not carry the inventory item's durable `supplier_id` in ledger metadata.
Purchasing and learning could not attribute those receipts after a supplier
rename without inventing identity from free-text notes. Tip **#1723** stamps
order-path `supplier_delivery` receipts from the supplier order but leaves
ad-hoc operator receipts out of scope.

## Change

- Domain: `services/domain/receiptSupplierAttribution.ts` stamps/validates
  attribution from `inventory_items.supplier_id` and soft-reads
  `metadata.supplier_id`
- Reuses tip `OPERATOR_RECEIPT_SOURCE` from `inventoryLedger` (no parallel
  constant declaration)
- Additive BEFORE INSERT tip
  `private.validate_operator_receipt_supplier_attribution` — does not
  redeclare `record_inventory_event` / `record_supplier_delivery`
- Migration renamed to
  `20261110260000_operator_receipt_supplier_attribution.sql`
  (alone-OK `20261110190000`; tip tip is `20261110250000`)
- Demo + hosted repositories stamp the authoritative supplier before the ledger
  write so idempotent retries compare equal metadata
- Transport maps hosted ad-hoc attribution messages to terminal
  `missing_supplier` / `supplier_mismatch` / `invalid_supplier` **after** tip
  `supplier delivery` matching so order-path attribution messages keep
  `invalid_supplier_delivery_reference`
- Tip pgTAP fixtures that **accept** `operator_receipt` now include matching
  `metadata.supplier_id`
- pgTAP plan=5 from assertion call sites

## Soft-seq recon

Kept tip stack through #1723 (receipt allowlist, forged supplier_delivery
provenance, supplier_delivery durable attribution, expiration dating, waste
reason evidence, future-dated rejection, delivery history source labels, etc.).
Reused tip `OPERATOR_RECEIPT_SOURCE`. Did not wrap contested receive RPCs. Did
not touch contested order-receive stacks (#670 / #1108 / #1109).

## Verification

- `npm run typecheck` — passed
- focused: `tests/receiptSupplierAttribution.test.ts` +
  `tests/receiptSupplierAttributionMigration.test.ts` — 10/10
- Assertion call sites counted from source: **57**
- `npm test` — 874 total / 867 pass / 0 fail / 7 cancelled (inherited
  recalculationCycles withTimeout)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed
- Docker pgTAP source at
  `supabase/tests/database/operator_receipt_supplier_attribution.test.sql`
  (plan=5 from assertion call sites)
