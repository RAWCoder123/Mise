# Cupful alias standard units

Date: 2026-12-03  
Branch: `cursor/mise-cupful-alias-standard-units-ready`  
Baseline: `origin/main` @ `78da7376`  
Ready invent from draft #1454 with MISE-005D COLLATE "C" retained.

## Gap

Culinary tip vocabulary already admits `cup` / `cups` as verified US customary cup → ml standards (`236.5882365`). Cambridge Dictionary defines **cupful** as the amount a cup holds. Oxford records plural **cupfuls** and the older irregular **cupsful**. Those amount-word spellings still failed closed as draft/unknown units, blocking receive, count, waste, and recipe depletion when recipes or invoice lines used cupful wording.

Draft #1454 refreshed `normalize_standard_unit_key` with unpinned `lower()`/`trim()`, which would wipe MISE-005D (#1468) locale pinning if merged after it.

## Fix

Additive migration `20261203140000_cupful_alias_standard_units.sql`:

- Refreshes `private.normalize_standard_unit_key`, `private.canonical_unit_for_standard_unit`, and `private.canonical_quantity_per_standard_unit`.
- Admits `cupful` / `cupfuls` / `cupsful` → `ml` @ `236.5882365`.
- Pins every lower/trim inside `normalize_standard_unit_key` to `COLLATE "C"` (soft additive with #1468).
- Retains #1433–#1453 culinary + count + floz + mass + tablespoon + cc + milligram + teaspoon + cl/dl + hectoliter + pint/quart + mgs/ozs/lt/ltr + ct/cnt/dozen + tbspn + tablespoonful + teaspoonful + milligramme + kilogramme + tonne + gramme vocabulary so a later replace cannot wipe earlier tips.
- Draft-only backfill for newly qualifying inventory rows; verified pack/manager conversions stay untouched.
- Revokes PUBLIC/anon/authenticated/service_role execute on the helper functions.

Client parity:

- `services/domain/operationalMapping.ts` `DIRECT_UNITS` + exported `CUPFUL_ALIAS_STANDARD_UNITS`, with `asciiLowerCLocale` (no `toLocaleLowerCase`).
- `services/domain/inventoryUnits.ts` collapses cupful forms onto the `cup` identity with the same C-locale ASCII lower.

## Merge order

Land after #1468 (MISE-005D) so this later replace keeps the locale pin while adding cupful arms. Close draft #1454 when merged.

## Still fail-closed

- Bare `ton` / `tons` / `t`; short ton; long ton
- Pack/container words (`case`, `btl`, `cs`, `pk`, box)
- Mass↔volume without density
- Unicode `cm³`
- Bare glass/mug amount words without labeled cup equivalence

## Evidence labels

- Cambridge Dictionary: cupful = the amount contained in a cup
- Oxford: cupfuls / cupsful plurals
- Factor parity with existing culinary `cup` / `cups` arms

## Verification

- Focused `tests/cupfulAliasStandardUnitsMigration.test.ts`
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`

## Alone-OK

Does not edit FEFO/receipt-expiration (#1237), transfer location (#1100/#1277), cash-refund diagnostics (#362), or barcode (#218) paths. Stacks after gramme tip vocabulary and soft-additive with #1468.
