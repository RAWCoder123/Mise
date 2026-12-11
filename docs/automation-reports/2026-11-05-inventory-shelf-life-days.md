# Add inventory shelf life days for spoilage risk (2026-12-07)

## Summary

Ready re-cut of draft **#1117** onto `origin/main` @ `78da7376`.

Managers can set `shelf_life_days` on inventory items. When projected coverage
exceeds that shelf life, Mise surfaces spoilage risk on inventory predictions
and waste overstock insights without inventing lot expiration dates or changing
purchase/send authority.

## Changes

- Additive migration `20261105180000_inventory_shelf_life_days.sql` (default 0
  preserves prior behavior; check constraint 0–3650)
- Extends service-owned inventory policy patch allowlist + Edge validation
  (`par_level`, `reorder_threshold`, `shelf_life_days`) on top of the MISE-003C
  policy-only contract
- Domain helpers: shelf life of 0 keeps the generic three-day overstock
  heuristic; acute stockout labels stay ahead of spoilage copy
- Inventory detail settings + EN / ES / zh-Hans
- Demo defaults for a few perishable items

## Out of scope

- Lot-level expiration dating on receive (#1539 / #1237; contested receive
  stacks #670 / #1108–#1109)
- FEFO consume surfaces that need receipt lot dates
- Lead time / MOQ (#1116), pack rounding (#1106), purchase-unit ops (#1239)
- Purchase approval or supplier-send authority

## Alone-OK

Item-level perishability policy is orthogonal to open lot-dating and contested
receive stacks. Soft-additive with inventory-detail / i18n / policy-patch tips.

## Verification

- `npm run typecheck`
- Focused `tests/inventoryShelfLifePolicy.test.ts`
- Assertion call sites counted from source: **23**
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- pgTAP source at `supabase/tests/database/inventory_shelf_life_days.test.sql`
  (plan=5 from assertion call sites)

Close #1117 when merged.
