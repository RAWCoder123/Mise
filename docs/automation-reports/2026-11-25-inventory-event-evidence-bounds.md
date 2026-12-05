# Bound inventory event evidence fields

Date: 2026-12-05  
Branch: `cursor/mise-inventory-event-evidence-bounds-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1261

## Gap

`inventory_events` capped `source`, `client_event_id`, and `idempotency_key`, but left
`metadata`, `source_reference`, and `reason_code` unbounded. An authenticated
owner/admin/manager could call `record_inventory_event` with megabyte-scale JSON or
free-text and permanently enlarge the append-only ledger—including
`supplier_delivery` receipts that skip Activity emission.

## Change

- Domain `acceptInventoryEvent` rejects oversized metadata / source_reference /
  reason_code so offline outbox paths settle without retry loops.
- Additive BEFORE INSERT trigger
  `private.reject_oversized_inventory_event_evidence` raises the same failures as
  `22023` for every insert path.
- Table CHECK constraints mirror the 8 KiB / 200 / 80 bounds as defense in depth.
- Transport maps the hosted messages to terminal outbox reasons ahead of the
  generic `evidence` matcher.

## Alone-OK

Does not overlap forged Mise attribution (#1260), supplier_delivery provenance
(#1259), count-session authority (#388/#393), correction supersede (#394/#395),
usage/adjustment evidence (#396), or the purchase-line invent stack.
Orthogonal to reason-code slug #1279/#ready and source slug #1281/#ready; soft
additive with blank source_reference #1517 (shape vs length).

## Verification

- `npm run typecheck` — passed
- focused evidence-bounds / ledger / transport — 17/17 passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan committed from assertion call sites
