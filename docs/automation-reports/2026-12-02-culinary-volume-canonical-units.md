# Culinary volume canonical units

Date: 2026-12-02  
Branch: `cursor/mise-culinary-volume-canonical-units`

## Gap

Inventory and recipe paths already convert tsp/tbsp/fl oz into canonical `ml`,
but common restaurant labels (`cup`, `pint`, `quart`, `gallon`) and British
`litre`/`millilitre` spellings failed closed as unknown/draft units. That blocked
receive, count, waste, and recipe depletion for otherwise standard volumes.

No open PR covered this vocabulary (density and same-dimension tips remain
separate).

## Change

- Expand `private.canonical_unit_for_standard_unit` and
  `private.canonical_quantity_per_standard_unit` with US customary culinary
  volumes (1 cup = 8 fl oz) plus British litre spellings.
- Mirror the same factors in `services/domain/operationalMapping.ts`.
- Add inventory unit aliases for plural/gal collapse.
- Backfill only unverified/null-canonical rows whose unit is newly recognized;
  verified pack conversions stay untouched.

## Alone-OK

Does not re-open density verification (#1432), same-dimension conversion
(#1431), pack verification (#187/#335), or purchase-unit ad-hoc ops (#1239).

## Verification

- Focused unit/migration pins
- `npm run typecheck`
- `npm test`
- `npm run security:static` / `npm run security:backend` when available
