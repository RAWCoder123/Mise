# Admit `tbspn` as a verified tablespoon standard

Date: 2026-12-03  
Branch: `cursor/mise-tablespoon-tbspn-alias-standard-units`  
Baseline: `origin/main` @ `78da7376`

## Gap

Tip #1438 admits recipe-card tablespoon shorts `tbs` / `tbl`, and tip #1441 admits
the parallel teaspoon form `tspn`. Cambridge Dictionary lists `tbspn` as an
alternate written abbreviation for tablespoon / tablespoonful beside `tbsp`, but
standard-unit helpers still left `tbspn` as draft/unknown. Receive, count, waste,
and recipe depletion therefore failed closed when prep sheets or vendor catalogs
used that spelling, and recipe compatibility failed across `tbspn` vs `tbsp`.

## Fix

- Additive migration `20261203070000_tablespoon_tbspn_alias_standard_units.sql`
  refreshes `private.normalize_standard_unit_key` and both canonical helpers.
- Adds `tbspn` → 14.78676478125 ml (US culinary tablespoon).
- Retains #1433–#1446 culinary / count / floz / mass / tablespoon-short /
  cubic-centimeter / milligram / teaspoon-short / cl-dl / hectoliter /
  pint-quart / mgs-ozs-lt-ltr / ct-cnt-dozen vocabulary so this later replace
  cannot wipe earlier tips if they land first.
- Draft-only backfill; verified pack or manager-set conversions stay untouched.
- Client `DIRECT_UNITS` + `inventoryUnits` aliases collapse `tbspn` onto the
  `tbsp` identity (including period-stripped `tbspn.`).

## Alone-OK

Does not re-open density (#1432), same-dimension conversion (#1431), culinary
volumes (#1433), count aliases (#1434), punctuated keys (#1435), compact
fluid-ounce (#1436), common mass aliases (#1437), tablespoon shorts (#1438),
cubic-centimeter (#1439), milligram (#1440), teaspoon shorts (#1441), European
cl/dl (#1442), hectoliter (#1443), pint/quart abbreviations (#1444),
mgs/ozs/lt/ltr (#1445), count/dozen abbreviations (#1446), pack/canonical verify
UI (#187/#335), purchase-unit ops (#1239), barcode capture (#218), FEFO (#1237),
transfer stacks (#1100/#1277), or cash-refund restock (#362).

Does not invent bare `t` (ambiguous), unicode `cm³`, British `milligramme(s)`,
or pack/container words (`btl` / `cs` / `pk` / case / box).

## Verification

- Focused `tests/tablespoonTbspnAliasStandardUnitsMigration.test.ts`
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm test`

## Classification

Controlled pilot-ready inventory-accuracy tip. App Store blockers remain external.
