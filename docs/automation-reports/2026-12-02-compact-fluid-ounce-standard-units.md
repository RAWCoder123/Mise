# Compact fluid-ounce standard units

Date: 2026-12-02  
Branch: `cursor/mise-compact-fluid-ounce-aliases`  
Baseline: `origin/main` @ `78da7376`

## Gap

Vendor invoices and POS catalogs often write compact fluid-ounce labels such as
`floz`, `fl.oz`, `fluid oz`, or `fluidounce`. Client `operationalMapping`
already strips periods before DIRECT_UNITS lookup, so `fl.oz` becomes `floz` —
but neither DIRECT_UNITS nor SQL `canonical_unit_for_standard_unit` recognized
those compact forms. Spaced `fl oz` / `fl. oz` already worked; the compact
spellings stayed `draft` / `unknown_unit` and blocked receive, count, waste,
and recipe depletion. Recipe compatibility also failed across `floz` vs
`fl oz` / `fluid ounce` because `inventoryUnits` had no shared identity.

## Fix

- Additive migration introduces / refreshes `private.normalize_standard_unit_key`
  and routes both canonical helpers through it.
- Adds compact fluid-ounce arms: `floz`, `flozs`, `fl ozs`, `fluid oz`,
  `fluidounce`, `fluidounces` (same US fl oz → ml factor as existing `fl oz`).
- Retains culinary volume / British litre and count-unit each vocabulary so a
  later timestamp cannot wipe #1433 / #1434 if those tips land first.
- Draft-only backfill; verified pack or manager-set conversions stay untouched.
- Client DIRECT_UNITS + `inventoryUnits` aliases collapse compact / punctuated
  fluid-ounce labels onto `fl oz` identity (with period stripping).

## Alone-OK

Does not re-open density (#1432), same-dimension conversion (#1431), culinary
volumes (#1433), count aliases (#1434), punctuated keys (#1435), pack/canonical
verify UI (#187/#335), purchase-unit ops (#1239), or barcode capture (#218).

## Verification

Recorded at tip completion in the PR body.

## Out of scope

Landing/merging open MERGEABLE tips #1431–#1435 / #670 / #218; FEFO; transfer
location FK; cash-refund restock; live hosted migration apply.
