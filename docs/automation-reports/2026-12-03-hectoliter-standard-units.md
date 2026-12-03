# Hectoliter standard units

Date: 2026-12-03  
Branch: `cursor/mise-hectoliter-standard-units`  
Baseline: `origin/main` @ `78da7376`

## Gap

Beer and wine wholesale catalogs, European beverage procurement, and keg
inventory sheets often write volume as `hl` / `hectoliter(s)` /
`hectolitre(s)`. Client `DIRECT_UNITS` and SQL already recognize `ml` / `l` /
`liter(s)` (and open tip #1442 admits `cl`/`dl`), but hectoliter stayed
`draft` / `unknown_unit` and blocked receive, count, waste, and recipe
depletion. Recipe compatibility also failed across `hl` / `hectoliter`
spellings.

## Fix

- Additive migration `20261203030000_hectoliter_standard_units.sql` refreshes
  `private.normalize_standard_unit_key` and both canonical helpers.
- Adds hectoliter arms: `hl` family → 100000 ml (100 l).
- Retains culinary volume / British litre, count-unit each, compact
  fluid-ounce, common mass-alias, tablespoon-short, cubic-centimeter,
  milligram, teaspoon-short, and European cl/dl vocabulary so this later
  replace cannot wipe #1433–#1442 if those tips land first.
- Draft-only backfill; verified pack or manager-set conversions stay untouched.
- Client `DIRECT_UNITS` + `inventoryUnits` aliases collapse the same labels onto
  the `hl` identity (including period-stripped `hl.`).

## Alone-OK

Does not re-open density (#1432), same-dimension conversion (#1431), culinary
volumes (#1433), count aliases (#1434), punctuated keys (#1435), compact
fluid-ounce (#1436), common mass aliases (#1437), tablespoon shorts (#1438),
cubic-centimeter (#1439), milligram (#1440), teaspoon shorts (#1441), European
cl/dl (#1442), pack/canonical verify UI (#187/#335), purchase-unit ops (#1239),
or barcode capture (#218).

Does not invent bare `t` (ambiguous teaspoon/tablespoon), unicode `cm³`,
British `milligramme(s)`, or imperial-only gallon/pint variants.

## Verification

- `node --test --import tsx tests/hectoliterStandardUnitsMigration.test.ts` → 4/4 pass
- `npm run typecheck` → pass
- `npm run security:static` → pass
- `npm run security:backend` → pass
- `npm test` → 687 pass / 0 fail / 0 cancelled

Tip commit recorded on this branch after the gates above.
