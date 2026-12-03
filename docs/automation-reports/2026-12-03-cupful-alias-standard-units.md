# Cupful alias standard units

Date: 2026-12-03  
Branch: `cursor/mise-cupful-alias-standard-units`  
Baseline: `origin/main` @ `78da7376`

## Gap

Culinary tip vocabulary already admits `cup` / `cups` as verified US customary cup → ml standards (`236.5882365`). Cambridge Dictionary defines **cupful** as the amount a cup holds. Oxford records plural **cupfuls** and the older irregular **cupsful**. Those amount-word spellings still failed closed as draft/unknown units, blocking receive, count, waste, and recipe depletion when recipes or invoice lines used cupful wording.

## Fix

Additive migration `20261203140000_cupful_alias_standard_units.sql`:

- Refreshes `private.normalize_standard_unit_key`, `private.canonical_unit_for_standard_unit`, and `private.canonical_quantity_per_standard_unit`.
- Admits `cupful` / `cupfuls` / `cupsful` → `ml` @ `236.5882365`.
- Retains #1433–#1453 culinary + count + floz + mass + tablespoon + cc + milligram + teaspoon + cl/dl + hectoliter + pint/quart + mgs/ozs/lt/ltr + ct/cnt/dozen + tbspn + tablespoonful + teaspoonful + milligramme + kilogramme + tonne + gramme vocabulary so a later replace cannot wipe earlier tips.
- Draft-only backfill for newly qualifying inventory rows; verified pack/manager conversions stay untouched.
- Revokes PUBLIC/anon/authenticated/service_role execute on the helper functions.

Client parity:

- `services/domain/operationalMapping.ts` `DIRECT_UNITS` + exported `CUPFUL_ALIAS_STANDARD_UNITS`.
- `services/domain/inventoryUnits.ts` collapses cupful forms onto the `cup` identity (with period stripping aligned to SQL).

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
- `npm test`
- `npm run security:static`
- `npm run security:backend`

## Alone-OK

Does not edit FEFO/receipt-expiration (#1237), transfer location (#1100/#1277), cash-refund diagnostics (#362), or barcode (#218) paths. Stacks after gramme tip vocabulary only.
