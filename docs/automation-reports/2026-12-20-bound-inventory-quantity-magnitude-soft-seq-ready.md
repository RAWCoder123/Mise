# Soft-seq ready: bound inventory quantity magnitude (2026-12-20)

## Summary

Soft-seq ready-cut of alone-OK **#1608** (Bound inventory ledger quantity magnitude at 1e6; draft **#371**) onto tip **#1756** (`cursor/mise-demo-dataset-timezone-fail-closed-soft-seq-ready` @ `1a451c2b`).

Ready branch HEAD: `864a8698` on `cursor/mise-bound-inventory-quantity-magnitude-soft-seq-ready`.

## Change

- Domain: `acceptInventoryEvent` rejects `quantity_too_large` via shared `INVENTORY_EVENT_QUANTITY_MAX`
- `operatingLimits.inventoryQuantity` shares that constant
- Transport maps hosted magnitude exception ahead of the generic quantity matcher
- Additive migration `20261111120000_bound_inventory_event_quantity_magnitude.sql` (CHECK + BEFORE INSERT; does not redeclare `record_inventory_event`)
- pgTAP plan **31** derived from assertion call sites in tip `inventory_event_ledger.test.sql` (30 tip + 1 magnitude)

## Soft-seq recon

Cherry-picked `fffb0718` onto tip #1756. Conflicts resolved by keeping tip lookback / zero / future / waste / session / noop-stockout guards and inserting the magnitude bound beside them:

- `securityLimits.ts` — keep tip lookback constants; add `INVENTORY_EVENT_QUANTITY_MAX`
- `inventoryLedger.ts` — import both tip lookback + magnitude constants; keep tip waste validation
- `inventoryEventTransport.ts` — keep tip matcher order; add magnitude arm before generic `quantity`
- pgTAP plan `30` → `31` (source assertion call sites); migration static pin updated accordingly
- Preserve tip inventoryLedger / transport tests; append magnitude coverage

## Supersedes

- Alone-OK ready **#1608** (`cursor/mise-bound-inventory-quantity-magnitude-ready`)
- Draft **#371** (`cursor/mise-bound-inventory-event-quantity`)

Do not also merge those once this soft-seq PR merges.

## Verification

- `npm run typecheck`
- Focused: inventoryLedger / transport / magnitude migration — 20/20
- pgTAP assertion call sites counted from source: **31** (matches `select plan(31)`)
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`

## Out of scope

- Quantity scale / decimal places (#1609 / #377)
- Contested receive stacks (#670 / #1108–#1109)
- Transfer FK (#1100 / #1556)
