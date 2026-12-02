# Same-dimension recipe → inventory unit conversion

Date: 2026-12-02  
Baseline: `origin/main` @ `78da7376`

## Gap

Hosted purchase authority (`private.purchase_units_compatible`) already treats
standard units in the same canonical dimension as compatible (for example
`oz` with `lb` when the item canonical unit is `g`). Client prediction,
operational signals, and recipe save used exact label matching only, so same-
dimension recipes were ignored for depletion and could not be saved without a
manual unit rewrite.

## Change

- Extend `services/domain/inventoryUnits.ts` with standard-canonical parity,
  same-dimension compatibility, and exact quantity conversion into the
  inventory storage unit.
- Thread conversion through prediction, usage estimation, operational signals,
  recipe save, setup recipe ingest, and the operational-workflows Edge path.
- New saves normalize onto the inventory unit with converted quantity so Recipes
  stays aligned with the existing repair direction.
- Mass↔volume and pack units remain fail-closed without density/pack proof.

## Verification

- Focused: `tests/inventoryUnitConversion.test.ts`, `tests/algorithmBoundaries.test.ts`
- `npm run typecheck`
- `npm test`
