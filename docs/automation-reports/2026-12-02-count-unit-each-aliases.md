# Count-unit each aliases

Date: 2026-12-02  
Branch: `cursor/mise-count-unit-each-aliases`  
Baseline: `origin/main` @ `78da7376`

## Gap

Inventory items labeled `units`, `piece`, `pieces`, `pc`, or `pcs` failed closed as unknown/draft units in SQL auto-verify and operational quantity mapping, even though client recipe helpers already collapsed `units` → `each`. That blocked receive, count, waste, and recipe depletion for common count labels.

## Fix

- Additive migration replaces `canonical_unit_for_standard_unit` and `canonical_quantity_per_standard_unit` with the new aliases (quantity 1 → `each`).
- Draft-only backfill for rows that newly qualify; verified pack conversions stay untouched.
- Mirror aliases in `operationalMapping` DIRECT_UNITS and `inventoryUnits`.
- Pin SQL↔TS vocabulary parity with focused tests.

## Alone-OK

Does not re-open density (#1432), same-dimension conversion (#1431), pack/canonical verify UI (#187/#335), purchase-unit ops (#1239), or barcode capture (#218).

Client TypeScript only adds the count aliases. The SQL replace retains #1433 culinary volume / British litre `when` arms so a later migration timestamp cannot wipe that tip if both land. It does not claim client culinary-volume parity; that remains #1433.

## Verification

Recorded at tip completion in the PR body.
