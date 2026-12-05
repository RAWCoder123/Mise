# Inventory transfer quantity_moved evidence

Date: 2026-12-05  
Branch: `cursor/mise-transfer-quantity-moved-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1278

## Gap

`public.record_inventory_event` accepted any `p_metadata` for
`event_type = 'transfer'`. Production `transfer_inventory` stamps positive
`metadata.quantity_moved`. A manager JWT could mint transfer with missing /
zero / negative / string `quantity_moved` and forge movable-amount provenance.

## Change

- Domain: reject `transfer_requires_quantity_moved` unless metadata carries a
  finite number `quantity_moved` strictly greater than zero.
- Additive BEFORE INSERT trigger + NOT VALID CHECK.
- Transport maps hosted `22023` messages ahead of the generic quantity matcher.
- pgTAP plan=9 from assertion call sites.

## Alone-OK

Orthogonal to transfer-source #1269, transfer-reason #1276/#1544, transfer
location #1277 (after #1100), and purchase-line tips.

## Verification

- `npm run typecheck` — passed
- focused transfer quantity_moved suite — passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan=9 committed from assertion call sites
