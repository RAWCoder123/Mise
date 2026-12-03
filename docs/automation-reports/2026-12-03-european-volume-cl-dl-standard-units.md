# European volume cl/dl standard units

Date: 2026-12-03  
Branch: `cursor/mise-european-volume-cl-dl-standard-units`  
Baseline: `origin/main` @ `78da7376`

## Gap

Beverage labels, EU vendor catalogs, and European prep sheets often write
volume as `cl` / `dl` (and `centiliter(s)` / `centilitre(s)` /
`deciliter(s)` / `decilitre(s)`). Client `DIRECT_UNITS` and SQL already
recognize `ml` / `l` / `liter(s)`, but the SI intermediate forms stayed
`draft` / `unknown_unit` and blocked receive, count, waste, and recipe
depletion. Recipe compatibility also failed across `cl` / `centiliter`
spellings.

## Fix

- Additive migration `20261203020000_european_volume_cl_dl_standard_units.sql`
  refreshes `private.normalize_standard_unit_key` and both canonical helpers.
- Adds European volume arms: `cl` family → 10 ml; `dl` family → 100 ml.
- Retains culinary volume / British litre, count-unit each, compact
  fluid-ounce, common mass-alias, tablespoon-short, cubic-centimeter,
  milligram, and teaspoon-short vocabulary so this later replace cannot wipe
  #1433–#1441 if those tips land first.
- Draft-only backfill; verified pack or manager-set conversions stay untouched.
- Client `DIRECT_UNITS` + `inventoryUnits` aliases collapse the same labels onto
  the `cl` / `dl` identities (including period-stripped `cl.` / `dl.`).

## Alone-OK

Does not re-open density (#1432), same-dimension conversion (#1431), culinary
volumes (#1433), count aliases (#1434), punctuated keys (#1435), compact
fluid-ounce (#1436), common mass aliases (#1437), tablespoon shorts (#1438),
cubic-centimeter (#1439), milligram (#1440), teaspoon shorts (#1441),
pack/canonical verify UI (#187/#335), purchase-unit ops (#1239), or barcode
capture (#218).

Does not invent bare `t` (ambiguous teaspoon/tablespoon), unicode `cm³`, or
British `milligramme(s)`.

## Verification

- `node --test --import tsx tests/europeanVolumeClDlStandardUnitsMigration.test.ts` → 4/4 pass
- `npm run typecheck` → pass
- `npm run security:static` → pass
- `npm run security:backend` → pass
- `npm test` → 687 pass / 0 fail / 0 cancelled

Tip commit recorded on this branch after the gates above.
