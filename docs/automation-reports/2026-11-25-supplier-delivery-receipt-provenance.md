# Fail closed forged supplier_delivery receipt sources

Date: 2026-12-05  
Branch: `cursor/mise-supplier-delivery-receipt-provenance-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1259

## Gap

Managers could call `record_inventory_event` with `event_type=receipt` and
`source=supplier_delivery` without naming a same-tenant delivery row. That
privileged label suppressed Activity, falsified order-path provenance, and still
moved on-hand.

## Change

- Domain rejects `receipt` + `source=supplier_delivery` without a UUID
  `sourceReference` (`invalid_supplier_delivery_reference`)
- Additive BEFORE INSERT trigger requires that UUID to exist on
  `supplier_deliveries(restaurant_id, id)`
- Demo `recordInventoryEvent` mirrors the existence check as a terminal reject
- Transport maps the hosted `22023` message ahead of generic matchers
- pgTAP plan=8 from assertion call sites

## Alone-OK

Orthogonal to receipt-source allowlist #1263/#1550 (this tip further binds
`supplier_delivery` to a same-tenant delivery row), count-session provenance,
supplier_id stamps, FEFO, and purchase-line tips.

## Verification

- `npm run typecheck` — passed
- focused provenance + ledger suite — passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan=8 committed from assertion call sites
