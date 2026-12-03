# Teaspoonful / tsps alias standard units

Date: 2026-12-03  
Branch: `cursor/mise-teaspoonful-tsps-alias-standard-units`  
Baseline: `origin/main` @ `78da7376`

## Gap

Cambridge Dictionary defines `tsp.` as a written abbreviation for
**teaspoonful** (also `tsp`; US also `t.`), with amount-word plurals
**teaspoonfuls** / **teaspoonsful**. Oxford Advanced Learner's and Longman list
plural `tsp` or **`tsps`**. Tip #1441 admitted `ts` / `tspn`, but the full
amount word `teaspoonful` and plural abbreviation `tsps` still stayed draft /
unknown and blocked receive, count, waste, and recipe depletion.

## Fix

- Additive migration `20261203090000_teaspoonful_tsps_alias_standard_units.sql`
  refreshes `private.normalize_standard_unit_key` and both canonical helpers.
- Adds teaspoonful arms:
  - `tsps` / `teaspoonful` / `teaspoonfuls` / `teaspoonsful`
    → 4.92892159375 ml (US culinary teaspoon).
- Retains #1433–#1448 culinary / count / floz / mass / tablespoon / cc /
  milligram / teaspoon / cl-dl / hectoliter / pint-quart / mgs-ozs-lt-ltr /
  ct-cnt-dozen / tbspn / tablespoonful-tbsps vocabulary so a later replace
  cannot wipe earlier tips.
- Draft-only backfill; verified pack or manager-set conversions stay untouched.
- Client `DIRECT_UNITS` + `inventoryUnits` aliases collapse the same labels onto
  the `tsp` identity (including period-stripped forms).

## Alone-OK

Does not reopen #1431–#1448, #187/#335, #1239, #218, #1237, #1100, #1277, or
#362. Does not invent bare `t`, unicode `cm³`, British `milligramme(s)`, or
pack/container words.

## Verification

- Focused `tests/teaspoonfulTspsAliasStandardUnitsMigration.test.ts`
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm test`

## Deploy

Apply additive migration
`20261203090000_teaspoonful_tsps_alias_standard_units.sql` before relying on
hosted teaspoonful / `tsps` verification.

## Next

Prefer landing MERGEABLE product tips #1431–#1448 and this tip. Scout anew
before inventing; British `milligramme(s)` remains a labeled-evidence
candidate. FEFO after #1237; transfer location FK after #1100+#1277;
cash-refund restock after #362.
