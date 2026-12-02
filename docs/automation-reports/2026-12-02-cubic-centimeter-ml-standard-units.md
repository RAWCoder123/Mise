# Cubic-centimeter ml standard units

Date: 2026-12-02  
Branch: `cursor/mise-cubic-centimeter-ml-aliases`  
Baseline: `origin/main` @ `78da7376`

## Gap

Lab notes, prep sheets, syringes, and vendor catalogs often write milliliters
as `cc` or `cm3`. Client DIRECT_UNITS and SQL already recognize `ml` /
`milliliter(s)`, but the cubic-centimeter forms stayed `draft` /
`unknown_unit` and blocked receive, count, waste, and recipe depletion.
Recipe compatibility also failed across `cc`/`cm3` vs `ml`.

## Fix

- Additive migration introduces / refreshes `private.normalize_standard_unit_key`
  and routes both canonical helpers through it.
- Adds cubic-centimeter arms: `cc`/`cm3` → 1 ml (exact SI identity).
- Retains culinary volume / British litre, count-unit each, compact
  fluid-ounce, common mass-alias, and tablespoon-short vocabulary so a later
  timestamp cannot wipe #1433 / #1434 / #1436 / #1437 / #1438 if those tips
  land first.
- Draft-only backfill; verified pack or manager-set conversions stay untouched.
- Client DIRECT_UNITS + `inventoryUnits` aliases collapse the same labels onto
  the `ml` identity (including period-stripped `c.c.`).

## Alone-OK

Does not re-open density (#1432), same-dimension conversion (#1431), culinary
volumes (#1433), count aliases (#1434), punctuated keys (#1435), compact
fluid-ounce (#1436), common mass aliases (#1437), tablespoon shorts (#1438),
pack/canonical verify UI (#187/#335), purchase-unit ops (#1239), or barcode
capture (#218).

## Verification

Recorded at tip completion in the PR body.

## Out of scope

Landing/merging open MERGEABLE tips #1431–#1438 / #670 / #218; FEFO; transfer
location FK; cash-refund restock; live hosted migration apply.
