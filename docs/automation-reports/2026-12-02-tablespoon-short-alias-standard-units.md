# Tablespoon short alias standard units

Date: 2026-12-02  
Branch: `cursor/mise-tablespoon-short-alias-standard-units`  
Baseline: `origin/main` @ `78da7376`

## Gap

Recipe cards, prep sheets, and vendor catalogs often write tablespoon as
`tbs` or `tbl`. Client DIRECT_UNITS and SQL already recognize `tbsp` /
`tablespoon` / `tablespoons`, but the short forms stayed `draft` /
`unknown_unit` and blocked receive, count, waste, and recipe depletion.
Recipe compatibility also failed across `tbs`/`tbl` vs `tbsp`.

## Fix

- Additive migration introduces / refreshes `private.normalize_standard_unit_key`
  and routes both canonical helpers through it.
- Adds tablespoon-short arms: `tbs`/`tbl` → 14.78676478125 ml (same factor as
  existing `tbsp`).
- Retains culinary volume / British litre, count-unit each, compact
  fluid-ounce, and common mass-alias vocabulary so a later timestamp cannot
  wipe #1433 / #1434 / #1436 / #1437 if those tips land first.
- Draft-only backfill; verified pack or manager-set conversions stay untouched.
- Client DIRECT_UNITS + `inventoryUnits` aliases collapse the same labels onto
  the `tbsp` identity (including period-stripped `tbs.` / `tbl.`).

## Alone-OK

Does not re-open density (#1432), same-dimension conversion (#1431), culinary
volumes (#1433), count aliases (#1434), punctuated keys (#1435), compact
fluid-ounce (#1436), common mass aliases (#1437), pack/canonical verify UI
(#187/#335), purchase-unit ops (#1239), or barcode capture (#218). Does not
invent `cc`/`cm3` — that remains a separate candidate.

## Verification

Recorded at tip completion in the PR body.

## Out of scope

Landing/merging open MERGEABLE tips #1431–#1437 / #670 / #218; FEFO; transfer
location FK; cash-refund restock; live hosted migration apply.
