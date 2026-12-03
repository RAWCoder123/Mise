# British milligramme alias standard units

Date: 2026-12-03  
Branch: `cursor/mise-milligramme-british-alias-standard-units`  
Baseline: `origin/main` @ `78da7376`

## Gap

Cambridge Dictionary lists **milligram** with **UK also milligramme** (written
abbreviation `mg`). Collins notes in BRIT also use **milligramme**, with plural
**milligrammes**. Tip #1440 admitted `mg` / `milligram` / `milligrams`, and tip
#1445 admitted `mgs`, but the British amount-word spellings still stayed draft /
unknown and blocked receive, count, waste, and recipe depletion when spice or
additive labels used the UK form.

## Fix

- Additive migration `20261203100000_milligramme_british_alias_standard_units.sql`
  refreshes `private.normalize_standard_unit_key` and both canonical helpers.
- Adds British milligramme arms:
  - `milligramme` / `milligrammes` → 0.001 g (same factor as mg).
- Retains #1433–#1449 culinary / count / floz / mass / tablespoon / cc /
  milligram / teaspoon / cl-dl / hectoliter / pint-quart / mgs-ozs-lt-ltr /
  ct-cnt-dozen / tbspn / tablespoonful-tbsps / teaspoonful-tsps vocabulary so a
  later replace cannot wipe earlier tips.
- Draft-only backfill; verified pack or manager-set conversions stay untouched.
- Client `DIRECT_UNITS` + `inventoryUnits` aliases collapse the same labels onto
  the `g` identity (including period-stripped forms).

## Alone-OK

Does not reopen #1431–#1449, #187/#335, #1239, #218, #1237, #1100, #1277, or
#362. Does not invent bare `t`, unicode `cm³`, or pack/container words.

## Verification

- Focused `tests/milligrammeBritishAliasStandardUnitsMigration.test.ts`
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm test`

## Deploy

Apply additive migration
`20261203100000_milligramme_british_alias_standard_units.sql` before relying on
hosted British milligramme verification.

## Next

Prefer landing MERGEABLE product tips #1431–#1449 and this tip. Scout anew
before inventing; FEFO after #1237; transfer location FK after #1100+#1277;
cash-refund restock after #362.
