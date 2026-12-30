# Soft-seq ready: bound inventory quantity scale (2026-12-20)

## Summary

Soft-seq ready-cut of alone-OK **#1609** (Bound inventory ledger quantity scale
to 6 decimals; draft **#377**) onto tip **#1757**
(`cursor/mise-bound-inventory-quantity-magnitude-soft-seq-ready` @ `e025e32e`).

Ready branch HEAD is the tip of `cursor/mise-bound-inventory-quantity-scale-soft-seq-ready`.

## Change

- Domain: `acceptInventoryEvent` rejects `invalid_quantity_scale` via
  `fractionalScale` + `LEDGER_QUANTITY_MAX_SCALE` (after magnitude)
- Transport maps hosted scale exception ahead of the generic quantity matcher
  (alongside tip magnitude / clock / waste / session arms)
- Additive migration `20261111130000_bound_inventory_event_quantity_scale.sql`
  (CHECK NOT VALID + BEFORE INSERT; does not redeclare `record_inventory_event`)
- Dedicated pgTAP plan **6** derived from source assertion call sites
- Magnitude transport pin window widened so scale and magnitude both precede
  the generic quantity arm

## Soft-seq recon

Cherry-picked `56ab858a` onto tip #1757. Conflicts resolved by keeping tip
lookback / zero / future / waste / session / noop-stockout / magnitude guards
and inserting the scale bound beside them:

- `securityLimits.ts` — keep tip magnitude + lookback; add `LEDGER_QUANTITY_MAX_SCALE`
- `inventoryLedger.ts` — import tip + scale constants; keep tip waste validation;
  add `fractionalScale` helper
- `inventoryEventTransport.ts` — keep tip matcher order; add scale arm before
  generic `quantity`
- Preserve tip inventoryLedger / transport / magnitude tests; append scale coverage

## Supersedes

- Alone-OK ready **#1609** (`cursor/mise-bound-inventory-quantity-scale-ready`)
- Draft **#377** (`cursor/mise-product-inspection-4fd9`)

Do not also merge those once this soft-seq PR merges.

## Verification

- `npm run typecheck`
- Focused: inventoryLedger / transport / quantityScaleMigration / quantityMagnitudeMigration — 29/29
- pgTAP assertion call sites counted from source: **6** (matches `select plan(6)`)
- `npm test` — 989 total / 982 pass / 0 fail / 7 cancelled (inherited)
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
