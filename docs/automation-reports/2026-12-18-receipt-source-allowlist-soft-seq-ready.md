# Inventory receipt source allowlist soft-seq ready cut

Date: 2026-12-18  
Branch: `cursor/mise-receipt-source-allowlist-soft-seq-ready`  
Soft-seq base: tip **#1719** (`cursor/mise-waste-reason-evidence-soft-seq-ready` @ `ee14c58e`)  
Supersedes: alone-OK **#1550** (and draft **#1263** when that is still open)

## Gap

`public.record_inventory_event` accepted any trimmed `p_source` (1–80 chars).
Production receipts only stamp `operator_receipt` (ad-hoc Log Delivery) and
`supplier_delivery` (order-path Mark received). A manager JWT could therefore
append a receipt with an arbitrary label such as `receiving` or `manual`, still
move on-hand, dodge double-count guards keyed on exact `operator_receipt`, and
forge or blank delivery-history source classification.

## Change

- Domain: `OPERATOR_RECEIPT_SOURCE` / `SUPPLIER_DELIVERY_RECEIPT_SOURCE` allowlist
  in `inventoryLedger`; `acceptInventoryEvent` rejects
  `unsupported_receipt_source` after missing-source and before clock guards
- Additive BEFORE INSERT tip
  `private.reject_unsupported_inventory_receipt_source` (exact trim match, no
  case folding)
- Migration renamed to `20261110230000_reject_unsupported_inventory_receipt_sources.sql`
  (alone-OK `20261125160000` sits after unused future stamps; tip tip is
  `20261110220000`)
- Transport maps hosted `22023` "receipt source" messages ahead of generic
  event-type / evidence matchers
- Fixture receipts that used legacy `receiving` now stamp `operator_receipt`
- pgTAP plan=8 from assertion call sites

## Soft-seq recon

Kept tip prediction facts + order-by/stockout/waste/put-away + lead-time/MOQ/
shelf-life/safety-stock + on-hand valuation + reject-noop + supplier delivery
schedules + receipt expiration dating + reject-future-dated ledger events +
waste reason evidence. Waste non-receipt pgTAP/domain acceptance fixtures stamp
allowlisted `spoilage` so tip waste-reason enforcement stays green. Future
receipt clock-guard fixture uses `operator_receipt` so tip
`future_dated_event` still fires instead of the new allowlist reason. Did not
wrap `record_inventory_event` / `record_supplier_delivery`. Did not touch
contested order-receive stacks (#670 / #1108 / #1109) or supplier_delivery
row-provenance (#1558 / #1259).

## Verification

- `npm run typecheck` — passed
- focused unsupported-receipt-source + deliveryHistory + inventoryLedger +
  inventoryEventTransport + inventoryOutbox* + authoritativeInventoryCount —
  78/78
- `npm test` — 847 total / 840 pass / 0 fail / 7 cancelled (inherited
  recalculationCycles withTimeout)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed
- Docker pgTAP source at
  `supabase/tests/database/unsupported_inventory_receipt_source.test.sql`
  (plan=8 from assertion call sites)
