# Pint/quart abbreviation standard units

Date: 2026-12-03  
Branch: `cursor/mise-pint-quart-abbreviation-standard-units`  
Baseline: `origin/main` @ `78da7376`

## Gap

MISE-004C’s purchase-line pack/size vocabulary already classifies `pt` /
`pts` / `qt` / `qts` as volume tokens beside `pint` / `quart` / `gallon`
(`20260903120000_mise_004c_purchase_line_ledger.sql`). Culinary tip #1433 and
later retained tips admit the full culinary words plus `gal` / `gals`, but the
compact abbreviations stayed `draft` / `unknown_unit` and blocked receive,
count, waste, and recipe depletion when invoices and inventory sheets wrote
`pt` or `qt`. Recipe compatibility also failed across `pt` / `pint` and
`qt` / `quart` spellings.

## Fix

- Additive migration `20261203040000_pint_quart_abbreviation_standard_units.sql`
  refreshes `private.normalize_standard_unit_key` and both canonical helpers.
- Adds abbreviation arms: `pt`/`pts` → 473.176473 ml (pint); `qt`/`qts` →
  946.352946 ml (quart).
- Retains culinary volume / British litre, count-unit each, compact
  fluid-ounce, common mass-alias, tablespoon-short, cubic-centimeter,
  milligram, teaspoon-short, European cl/dl, and hectoliter vocabulary so this
  later replace cannot wipe #1433–#1443 if those tips land first.
- Draft-only backfill; verified pack or manager-set conversions stay untouched.
- Client `DIRECT_UNITS` + `inventoryUnits` aliases collapse the same labels onto
  the `pint` / `quart` identities (including period-stripped `pt.` / `qt.`).

## Alone-OK

Does not re-open density (#1432), same-dimension conversion (#1431), culinary
full-word volumes (#1433), count aliases (#1434), punctuated keys (#1435),
compact fluid-ounce (#1436), common mass aliases (#1437), tablespoon shorts
(#1438), cubic-centimeter (#1439), milligram (#1440), teaspoon shorts (#1441),
European cl/dl (#1442), hectoliter (#1443), pack/canonical verify UI
(#187/#335), purchase-unit ops (#1239), barcode capture (#218), receipt
expiration / FEFO (#1237), or transfer location work (#1100/#1277).

Does not invent bare `t` (ambiguous teaspoon/tablespoon), `tbspn` without
separate labeled evidence, unicode `cm³`, British `milligramme(s)`, or
imperial-only gallon/pint variant spellings beyond the MISE-004C tokens.

## Verification

- `node --test --import tsx tests/pintQuartAbbreviationStandardUnitsMigration.test.ts` → 4/4 pass
- `npm run typecheck` → pass
- `npm run security:static` → pass
- `npm run security:backend` → pass
- `npm test` → 687 pass / 0 fail / 0 cancelled

Tip commit recorded on this branch after the gates above.
