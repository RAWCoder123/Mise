# Count abbreviation and dozen standard units

Date: 2026-12-03  
Branch: `cursor/mise-count-abbreviation-dozen-standard-units`  
Baseline: `origin/main` @ `78da7376`

## Gap

MISE-004C already labels `ct` / `cnt` beside `each` / `count` and names `dozen` / `doz` / `dz` as counting package words in the purchase-line pack vocabulary and counting-unit tests. Count-alias tip #1434 admits `units` / `piece` / `pc` / `pcs`, but those compact invoice abbreviations and the dozen family stayed draft/unknown in SQL auto-verify and operational quantity mapping, blocking receive, count, waste, and recipe depletion when inventory used those spellings.

## Fix

- Additive migration refreshes `normalize_standard_unit_key` plus both canonical helpers.
- `ct` / `cnt` → `each` @ quantity `1`.
- `dozen` / `doz` / `dz` → `each` @ quantity `12`.
- Draft-only backfill for rows that newly qualify; verified pack conversions stay untouched.
- Mirror conversions in `operationalMapping` DIRECT_UNITS.
- `inventoryUnits` collapses `ct` / `cnt` → `each` (1:1) and `dozen` / `doz` / `dz` → `dozen` identity so dozen does not silently match `each` without the factor-12 conversion path.
- Pin SQL↔TS vocabulary parity and labeled MISE-004C evidence with focused tests.

## Alone-OK

Does not re-open density (#1432), same-dimension conversion (#1431), pack/canonical verify UI (#187/#335), purchase-unit ops (#1239), barcode capture (#218), FEFO (#1237), transfer location FK (#1100/#1277), or cash-refund restock (#362).

SQL replace retains #1433–#1445 culinary / count / floz / mass / tablespoon / cc / milligram / teaspoon / cl-dl / hectoliter / pint-quart / mgs-ozs-lt-ltr vocabulary so a later timestamp cannot wipe those tips if they land first.

## Verification

- `npm run typecheck` passed
- Focused pins: `tests/countAbbreviationDozenStandardUnitsMigration.test.ts` 5/5
- `npm test`: 681 pass / 0 fail / 7 cancelled (inherited `withTimeout`)
- `npm run security:static` / `npm run security:backend` passed
