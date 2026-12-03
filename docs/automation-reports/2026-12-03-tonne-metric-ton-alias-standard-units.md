# Tonne / metric ton alias standard units

Date: 2026-12-03  
Branch: `cursor/mise-tonne-metric-ton-alias-standard-units`  
Baseline: `origin/main` @ `78da7376`

## Gap

Cambridge Dictionary defines **tonne** as a metric unit equal to **1,000
kilograms** (also **metric ton**). Collins likewise records **tonne** as
**1,000 kg** / **metric ton**. Prior mass tips admitted `kg` / `kilogram` /
`kilograms` / `kilo` / `kilos` / `kgs` / `kilogramme` / `kilogrammes`, but the
labeled metric-ton amount words still stayed draft / unknown and blocked
receive, count, waste, and recipe depletion when bulk commodity or wholesale
labels used `tonne` / `metric ton`.

## Fix

- Additive migration `20261203120000_tonne_metric_ton_alias_standard_units.sql`
  refreshes `private.normalize_standard_unit_key` and both canonical helpers.
- Adds metric-ton arms:
  - `tonne` / `tonnes` / `metric ton` / `metric tons` / `metric tonne` /
    `metric tonnes` → 1_000_000 g (exactly 1000 × the kilogram factor).
- Retains #1433–#1451 culinary / count / floz / mass / tablespoon / cc /
  milligram / teaspoon / cl-dl / hectoliter / pint-quart / mgs-ozs-lt-ltr /
  ct-cnt-dozen / tbspn / tablespoonful-tbsps / teaspoonful-tsps / milligramme /
  kilogramme vocabulary so a later replace cannot wipe earlier tips.
- Draft-only backfill; verified pack or manager-set conversions stay untouched.
- Client `DIRECT_UNITS` + `inventoryUnits` aliases collapse the same labels onto
  the tonne → g path (including period-stripped forms).

## Alone-OK

Does not reopen #1431–#1451, #187/#335, #1239, #218, #1237, #1100, #1277, or
#362. Does **not** invent bare `ton` / `tons` / `t`, US short ton, UK long ton,
unicode `cm³`, or pack/container words.

## Verification

- Focused `tests/tonneMetricTonAliasStandardUnitsMigration.test.ts`
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm test`

## Deploy

Apply additive migration
`20261203120000_tonne_metric_ton_alias_standard_units.sql` before relying on
hosted tonne / metric ton verification.

## Next

Prefer landing MERGEABLE product tips #1431–#1451 and this tip. Scout anew
before inventing; FEFO after #1237; transfer location FK after #1100+#1277;
cash-refund restock after #362.
