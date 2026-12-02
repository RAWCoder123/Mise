# Common mass alias standard units

Date: 2026-12-02  
Branch: `cursor/mise-common-mass-alias-standard-units`  
Baseline: `origin/main` @ `78da7376`

## Gap

Vendor invoices and European catalogs often write mass labels such as `gm`,
`gr`, `kilo`, `kilos`, or `kgs`. Client `inventoryUnits` already aliased
`kgs`→`kg` for recipe identity, but neither DIRECT_UNITS nor SQL
`canonical_unit_for_standard_unit` recognized those forms. Items stayed
`draft` / `unknown_unit` and blocked receive, count, waste, and recipe
depletion. Recipe compatibility also failed across `gm`/`gr` vs `g`/`gram`
and across `kilo`/`kilos` vs `kg`.

## Fix

- Additive migration introduces / refreshes `private.normalize_standard_unit_key`
  and routes both canonical helpers through it.
- Adds mass-alias arms: `gm`/`gr` → 1 g; `kgs`/`kilo`/`kilos` → 1000 g
  (same factors as existing `g` / `kg`).
- Retains culinary volume / British litre, count-unit each, and compact
  fluid-ounce vocabulary so a later timestamp cannot wipe #1433 / #1434 /
  #1436 if those tips land first.
- Draft-only backfill; verified pack or manager-set conversions stay untouched.
- Client DIRECT_UNITS + `inventoryUnits` aliases collapse the same labels onto
  `g` / `kg` identities.
- `gr` is treated as grams in restaurant catalogs; grain is not a Mise
  inventory dimension.

## Alone-OK

Does not re-open density (#1432), same-dimension conversion (#1431), culinary
volumes (#1433), count aliases (#1434), punctuated keys (#1435), compact
fluid-ounce (#1436), pack/canonical verify UI (#187/#335), purchase-unit ops
(#1239), or barcode capture (#218). Does not invent tablespoon shorts
(`tbs`/`tbl`) or `cc`/`cm3` — those remain separate candidates.

## Verification

Recorded at tip completion in the PR body.

## Out of scope

Landing/merging open MERGEABLE tips #1431–#1436 / #670 / #218; FEFO; transfer
location FK; cash-refund restock; live hosted migration apply.
