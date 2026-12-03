# British gramme alias standard units

Date: 2026-12-03  
Branch: `cursor/mise-gramme-british-alias-standard-units`  
Baseline: `origin/main` @ `78da7376`

## Gap

Cambridge Dictionary lists **gram** with UK also **gramme**. Collins likewise
records **gramme** as a variant spelling of **gram**. Prior mass tips admitted
`g` / `gram` / `grams` / `gm` / `gr` / `milligramme` / `kilogramme`, but the
British gramme amount words still stayed draft / unknown and blocked receive,
count, waste, and recipe depletion when dry-good or produce labels used
`gramme` / `grammes`.

## Fix

- Additive migration `20261203130000_gramme_british_alias_standard_units.sql`
  refreshes `private.normalize_standard_unit_key` and both canonical helpers.
- Adds British gramme arms:
  - `gramme` / `grammes` → 1 g (exactly the gram factor).
- Retains #1433–#1452 culinary / count / floz / mass / tablespoon / cc /
  milligram / teaspoon / cl-dl / hectoliter / pint-quart / mgs-ozs-lt-ltr /
  ct-cnt-dozen / tbspn / tablespoonful-tbsps / teaspoonful-tsps / milligramme /
  kilogramme / tonne vocabulary so a later replace cannot wipe earlier tips.
- Draft-only backfill; verified pack or manager-set conversions stay untouched.
- Client `DIRECT_UNITS` + `inventoryUnits` aliases collapse the same labels onto
  the g path (including period-stripped forms).

## Alone-OK

Does not reopen #1431–#1452, #187/#335, #1239, #218, #1237, #1100, #1277, or
#362. Does **not** invent bare `ton` / `tons` / `t`, unicode `cm³`, or
pack/container words.

## Verification

- Focused `tests/grammeBritishAliasStandardUnitsMigration.test.ts`
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm test`

## Deploy

Apply additive migration
`20261203130000_gramme_british_alias_standard_units.sql` before relying on
hosted British gramme verification.

## Next

Prefer landing MERGEABLE product tips #1431–#1452 and this tip. Scout anew
before inventing; FEFO after #1237; transfer location FK after #1100+#1277;
cash-refund restock after #362.
