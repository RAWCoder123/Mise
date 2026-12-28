# Supplier delivery receipt provenance soft-seq ready cut

Date: 2026-12-18  
Branch: `cursor/mise-supplier-delivery-receipt-provenance-soft-seq-ready`  
Soft-seq base: tip **#1720** (`cursor/mise-receipt-source-allowlist-soft-seq-ready` @ `33aafff9`)  
Supersedes: alone-OK **#1558** (and draft **#1259** when that is still open)

## Gap

Managers could call `record_inventory_event` with `event_type=receipt` and
`source=supplier_delivery` even when no same-tenant delivery existed. That
privileged label suppressed Activity emission, falsified order-path provenance,
and still moved on-hand. Tip **#1720** now fail-closes unsupported receipt
labels, but still allowed the privileged `supplier_delivery` label without a
matching delivery row.

## Change

- Domain: `receipt` + tip `SUPPLIER_DELIVERY_RECEIPT_SOURCE` requires a UUID
  `sourceReference` (`invalid_supplier_delivery_reference`), after tip
  allowlist/clock/quantity/waste guards
- Additive BEFORE INSERT tip
  `private.reject_forged_supplier_delivery_receipt_source` — does not redeclare
  `record_inventory_event`
- Migration renamed to
  `20261110240000_reject_forged_supplier_delivery_receipt_sources.sql`
  (alone-OK `20261125120000`; tip tip is `20261110230000`)
- Demo `recordInventoryEvent` mirrors the same-tenant delivery existence check
- Transport maps hosted `22023` "supplier delivery" messages **before** tip
  "receipt source" so the forged-provenance message is not shadowed
- Tip receipt-source pgTAP supplier_delivery fixture seeds a real same-tenant
  delivery row
- pgTAP plan=8 from assertion call sites

## Soft-seq recon

Kept tip prediction facts + order-by/stockout/waste/put-away + lead-time/MOQ/
shelf-life/safety-stock + on-hand valuation + reject-noop + supplier delivery
schedules + receipt expiration dating + reject-future-dated + waste reason
evidence + receipt source allowlist. Reused tip
`SUPPLIER_DELIVERY_RECEIPT_SOURCE` instead of a parallel constant. Did not wrap
`record_inventory_event` / `record_supplier_delivery`. Did not touch contested
order-receive stacks (#670 / #1108 / #1109).

## Verification

- `npm run typecheck` — passed
- focused provenance + receipt-source + ledger + transport + deliveryHistory —
  29/29
- `npm test` — 853 total / 846 pass / 0 fail / 7 cancelled (inherited
  recalculationCycles withTimeout)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed
- Docker pgTAP source at
  `supabase/tests/database/supplier_delivery_receipt_provenance.test.sql`
  (plan=8 from assertion call sites)
