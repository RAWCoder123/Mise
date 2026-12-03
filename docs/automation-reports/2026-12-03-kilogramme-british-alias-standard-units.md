# British kilogramme alias standard units

Date: 2026-12-03  
Branch: `cursor/mise-kilogramme-british-alias-standard-units`  
Baseline: `origin/main` @ `78da7376`

## Gap

Cambridge Dictionary lists **kilogram** with **UK also kilogramme**. Collins
records the British **kilogramme** spelling. Tip #1437 admitted `kg` /
`kilogram` / `kilograms` / `kilo` / `kilos` / `kgs`, but the British amount-word
spellings still stayed draft / unknown and blocked receive, count, waste, and
recipe depletion when bulk dry-good or produce labels used the UK form.

## Fix

- Additive migration `20261203110000_kilogramme_british_alias_standard_units.sql`
  refreshes `private.normalize_standard_unit_key` and both canonical helpers.
- Adds British kilogramme arms:
  - `kilogramme` / `kilogrammes` → 1000 g (same factor as kg).
- Retains #1433–#1450 culinary / count / floz / mass / tablespoon / cc /
  milligram / teaspoon / cl-dl / hectoliter / pint-quart / mgs-ozs-lt-ltr /
  ct-cnt-dozen / tbspn / tablespoonful-tbsps / teaspoonful-tsps / milligramme
  vocabulary so a later replace cannot wipe earlier tips.
- Draft-only backfill; verified pack or manager-set conversions stay untouched.
- Client `DIRECT_UNITS` + `inventoryUnits` aliases collapse the same labels onto
  the kg → g path (including period-stripped forms).

## Alone-OK

Does not reopen #1431–#1450, #187/#335, #1239, #218, #1237, #1100, #1277, or
#362. Does not invent bare `t`, unicode `cm³`, or pack/container words.

## Verification

- Focused `tests/kilogrammeBritishAliasStandardUnitsMigration.test.ts`
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm test`

## Deploy

Apply additive migration
`20261203110000_kilogramme_british_alias_standard_units.sql` before relying on
hosted British kilogramme verification.

## Next

Prefer landing MERGEABLE product tips #1431–#1450 and this tip. Scout anew
before inventing; FEFO after #1237; transfer location FK after #1100+#1277;
cash-refund restock after #362.
