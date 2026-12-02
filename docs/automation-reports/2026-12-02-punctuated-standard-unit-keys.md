# Punctuated standard unit keys

Date: 2026-12-02  
Branch: `cursor/mise-punctuated-standard-unit-keys`  
Baseline: `origin/main` @ `78da7376`

## Gap

Vendor invoices and operator entry often write punctuated unit labels such as
`fl. oz`, `lb.`, `oz.`, or `ea.`. Client `operationalMapping` already strips
periods before DIRECT_UNITS lookup, so demo/client inference verified those
rows. Hosted SQL helpers only `lower(trim(...))`, so the same labels stayed
`draft` and blocked receive, count, waste, and recipe depletion. Client
`inventoryUnits` also skipped period stripping, so `"lb."` vs `"lb"` failed
recipe compatibility.

## Fix

- Additive migration introduces `private.normalize_standard_unit_key` (strip
  periods, collapse whitespace, lower/trim) and routes both
  `canonical_unit_for_standard_unit` and `canonical_quantity_per_standard_unit`
  through it.
- Draft-only backfill for rows that newly qualify; verified pack or
  manager-set conversions stay untouched.
- Mirror period stripping in `inventoryUnits.canonicalInventoryUnit`.
- Pin SQL helper shape and TS punctuated parity with focused tests.

## Alone-OK

Does not re-open density (#1432), same-dimension conversion (#1431), culinary
volume standards (#1433), count aliases (#1434), pack/canonical verify UI
(#187/#335), purchase-unit ops (#1239), or barcode capture (#218).

The SQL replace retains #1433 culinary volume / British litre and #1434
count-unit `when` arms so a later migration timestamp cannot wipe those tips
if they land first. It does not claim client culinary-volume or count-alias
DIRECT_UNITS parity beyond what is already on `main`; those remain #1433/#1434.

## Verification

Recorded at tip completion in the PR body.
