# Teaspoon short alias standard units

Date: 2026-12-03  
Branch: `cursor/mise-teaspoon-short-alias-standard-units`  
Baseline: `origin/main` @ `78da7376`

## Gap

Recipe cards, prep sheets, and vendor catalogs often write teaspoon as `ts` or
`tspn`. Client `DIRECT_UNITS` and SQL already recognize `tsp` / `teaspoon` /
`teaspoons`, but the short forms stayed `draft` / `unknown_unit` and blocked
receive, count, waste, and recipe depletion. Recipe compatibility also failed
across `ts` / `tspn` vs `tsp`.

## Fix

- Additive migration `20261202310000_teaspoon_short_alias_standard_units.sql`
  refreshes `private.normalize_standard_unit_key` and both canonical helpers.
- Adds teaspoon-short arms: `ts` / `tspn` → 4.92892159375 ml (US culinary tsp).
- Retains culinary volume / British litre, count-unit each, compact fluid-ounce,
  common mass-alias, tablespoon-short, cubic-centimeter, and milligram
  vocabulary so this later replace cannot wipe #1433–#1440 if those tips land
  first.
- Draft-only backfill; verified pack or manager-set conversions stay untouched.
- Client `DIRECT_UNITS` + `inventoryUnits` aliases collapse the same labels onto
  the `tsp` identity (including period-stripped `ts.` / `tspn.`).

## Alone-OK

Does not re-open density (#1432), same-dimension conversion (#1431), culinary
volumes (#1433), count aliases (#1434), punctuated keys (#1435), compact
fluid-ounce (#1436), common mass aliases (#1437), tablespoon shorts (#1438),
cubic-centimeter (#1439), milligram (#1440), pack/canonical verify UI
(#187/#335), purchase-unit ops (#1239), or barcode capture (#218).

Does not invent bare `t` (ambiguous teaspoon/tablespoon), European `cl`/`dl`,
or British `milligramme(s)`.

## Verification

- `node --test --import tsx tests/teaspoonShortAliasStandardUnitsMigration.test.ts` → 4/4 pass
- `npm run typecheck` → pass
- `npm run security:static` → pass
- `npm run security:backend` → pass
- `npm test` → 680 pass / 0 fail / 7 cancelled (inherited withTimeout settle; same baseline pattern as #1440)

Tip commit recorded on this branch after the gates above.
