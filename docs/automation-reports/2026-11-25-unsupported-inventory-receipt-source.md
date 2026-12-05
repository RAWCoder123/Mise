# Unsupported inventory receipt source allowlist

Date: 2026-12-05  
Branch: `cursor/mise-receipt-source-allowlist-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1263

## Gap

Managers could call `record_inventory_event` with `event_type = receipt` and an
arbitrary `source`. Production receipts only stamp `operator_receipt` or
`supplier_delivery`. Arbitrary labels still moved on-hand while dodging
double-count guards and forging delivery-history badges.

## Change

- Domain rejects receipt sources outside `{operator_receipt, supplier_delivery}`
  (`unsupported_receipt_source`).
- Additive BEFORE INSERT trigger on every write path.
- Transport maps the hosted `22023` message ahead of generic matchers.
- pgTAP plan=8 from assertion call sites.

## Alone-OK

Orthogonal to supplier_delivery provenance #1259, other source allowlists,
receipt expiration #1539, and purchase-line tips.

## Verification

- `npm run typecheck` — passed
- focused receipt-source + deliveryHistory suite — passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan=8 committed from assertion call sites
