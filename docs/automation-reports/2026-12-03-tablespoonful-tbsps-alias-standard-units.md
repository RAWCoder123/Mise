# Tablespoonful / tbsps alias standard units

Date: 2026-12-03  
Branch: `cursor/mise-tablespoonful-tbsps-alias-standard-units`  
Baseline: `origin/main` @ `78da7376`

## Gap

Cambridge Dictionary defines `tbsp.` as a written abbreviation for
**tablespoonful** or **tablespoon**, lists also-forms `tbsp` / `tbspn`, and
gives plural `tbsp` or **`tbsps`**. Tip #1447 admitted `tbspn`, and tip #1438
admitted `tbs` / `tbl`, but the full amount word `tablespoonful` (plurals
`tablespoonfuls` / `tablespoonsful`) and plural abbreviation `tbsps` still
stayed draft / unknown and blocked receive, count, waste, and recipe depletion.

## Fix

- Additive migration `20261203080000_tablespoonful_tbsps_alias_standard_units.sql`
  refreshes `private.normalize_standard_unit_key` and both canonical helpers.
- Adds tablespoonful arms:
  - `tbsps` / `tablespoonful` / `tablespoonfuls` / `tablespoonsful`
    → 14.78676478125 ml (US culinary tablespoon).
- Retains #1433–#1447 culinary / count / floz / mass / tablespoon / cc /
  milligram / teaspoon / cl-dl / hectoliter / pint-quart / mgs-ozs-lt-ltr /
  ct-cnt-dozen / tbspn vocabulary so a later replace cannot wipe earlier tips.
- Draft-only backfill; verified pack or manager-set conversions stay untouched.
- Client `DIRECT_UNITS` + `inventoryUnits` aliases collapse the same labels onto
  the `tbsp` identity (including period-stripped forms).

## Alone-OK

Does not reopen #1431–#1447, #187/#335, #1239, #218, #1237, #1100, #1277, or
#362. Does not invent bare `t`, unicode `cm³`, British `milligramme(s)`,
teaspoonful / `tsps`, or pack/container words.

## Verification

- Focused `tests/tablespoonfulTbspsAliasStandardUnitsMigration.test.ts`
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm test`

## Deploy

Apply additive migration
`20261203080000_tablespoonful_tbsps_alias_standard_units.sql` before relying on
hosted tablespoonful / `tbsps` verification.

## Next

Prefer landing MERGEABLE product tips #1431–#1447 and this tip. Scout anew
before inventing; teaspoonful / `tsps` and British `milligramme(s)` are
labeled-evidence candidates. FEFO after #1237; transfer location FK after
#1100+#1277; cash-refund restock after #362.
