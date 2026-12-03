# Mgs/ozs/lt/ltr abbreviation standard units

Date: 2026-12-03  
Branch: `cursor/mise-mgs-ozs-lt-ltr-standard-units`  
Baseline: `origin/main` @ `78da7376`

## Gap

MISE-004C’s purchase-line unit-dimension vocabulary already classifies `mgs` /
`ozs` as mass tokens beside `mg` / `oz` and `lt` / `ltr` as volume tokens
beside `l` / `liter`
(`20260903120000_mise_004c_purchase_line_ledger.sql`). Milligram tip #1440 and
liter/culinary tips admit `mg` / `milligram(s)` and `l` / `liter` / `litre`,
and `oz` / `ounces` are already verified on main, but the compact plural /
invoice abbreviations `mgs`, `ozs`, `lt`, and `ltr` stayed `draft` /
`unknown_unit` and blocked receive, count, waste, and recipe depletion when
invoices and inventory sheets wrote those spellings. Recipe compatibility also
failed across `mgs` / `mg`, `ozs` / `oz`, and `lt` / `l` / `ltr`.

## Fix

- Additive migration `20261203050000_mgs_ozs_lt_ltr_standard_units.sql`
  refreshes `private.normalize_standard_unit_key` and both canonical helpers.
- Adds abbreviation arms: `mgs` → 0.001 g; `ozs` → 28.349523125 g; `lt` /
  `ltr` → 1000 ml.
- Retains culinary volume / British litre, count-unit each, compact
  fluid-ounce, common mass-alias, tablespoon-short, cubic-centimeter,
  milligram, teaspoon-short, European cl/dl, hectoliter, and pint/quart
  abbreviation vocabulary so this later replace cannot wipe #1433–#1444 if
  those tips land first.
- Draft-only backfill; verified pack or manager-set conversions stay untouched.
- Client `DIRECT_UNITS` + `inventoryUnits` aliases collapse the same labels onto
  the `mg` / `oz` / `l` identities (including period-stripped forms).

## Alone-OK

Does not re-open density (#1432), same-dimension conversion (#1431), culinary
full-word volumes (#1433), count aliases (#1434), punctuated keys (#1435),
compact fluid-ounce (#1436), common mass aliases (#1437), tablespoon shorts
(#1438), cubic-centimeter (#1439), milligram (#1440), teaspoon shorts (#1441),
European cl/dl (#1442), hectoliter (#1443), pint/quart abbreviations (#1444),
pack/canonical verify UI (#187/#335), purchase-unit ops (#1239), barcode
capture (#218), receipt expiration / FEFO (#1237), or transfer location work
(#1100/#1277).

Does not invent bare `t` (ambiguous teaspoon/tablespoon), `tbspn` without
separate labeled evidence, unicode `cm³`, or British `milligramme(s)`.

## Verification

- `node --test --import tsx tests/mgsOzsLtLtrStandardUnitsMigration.test.ts` → 4/4 pass
- `npm run typecheck` → pass
- `npm run security:static` → pass
- `npm run security:backend` → pass
- `npm test` → 680 pass / 0 fail / 7 cancelled (inherited `recalculationCycles` withTimeout harness)

Tip commit recorded on this branch after the gates above.
