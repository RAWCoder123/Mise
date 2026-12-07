# Bound inventory event quantity scale — 2026-12-07

Ready re-cut of draft **#377** onto `origin/main` @ `78da7376`.

## Why

Magnitude bounds (#371 / #1608) still allow dust like `1.0000001`. Canonical
conversions already round to 6 places; domain/demo/hosted insert paths did not
enforce that ceiling, so floating-point dust could pollute the append-only
ledger and create idempotency noise without changing meaningful on-hand stock.

## Changes

- Domain: `acceptInventoryEvent` rejects `invalid_quantity_scale` via
  `fractionalScale` + `LEDGER_QUANTITY_MAX_SCALE`
- Transport maps `Inventory event quantity scale exceeds supported limits`
  ahead of the generic quantity matcher
- Additive migration `20261111130000_bound_inventory_event_quantity_scale.sql`
  (CHECK NOT VALID + BEFORE INSERT; does not redeclare `record_inventory_event`)
- Dedicated pgTAP + static migration pins; exact error-message assertion

## Out of scope

- Quantity magnitude (#1608 / #371)
- Zero-quantity reject (#1119)
- Future-dated non-count events (#1604)
- Receive / expiration stacks

## Notes

Alone-OK vs security/timezone stacks. Soft-additive vs open ledger trigger
ready-cuts (#1608 / #1604 / #1119 / #1539 / #1592). Close #377 (and domain-only
#376) when merged.
