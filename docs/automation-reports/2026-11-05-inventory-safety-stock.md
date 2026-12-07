# Add inventory safety stock for reorder buffer risk (2026-12-07)

## Summary

Ready re-cut of draft **#1118** onto `origin/main` @ `78da7376`.

Managers can set `safety_stock` on inventory items. When projected on-hand
falls at or below a binding safety buffer
(`max(reorder_threshold, safety_stock)`), Mise raises Low/reorder signals and
safety-stock copy without inventing orders when stock is healthy or changing
purchase/send authority. Suggested quantities still restore to par.

## Changes

- Additive migration `20261105190000_inventory_safety_stock.sql` (default 0
  preserves prior behavior; check constraint 0–1,000,000)
- Extends service-owned inventory policy patch allowlist + Edge validation
  (`par_level`, `reorder_threshold`, `safety_stock`) on top of the MISE-003C
  policy-only contract
- Domain helpers: safety stock of 0 keeps reorder-threshold-only triggers;
  hard stockouts stay Critical ahead of softer buffer warnings
- Inventory detail settings + EN / ES / zh-Hans
- Demo defaults for a few protein/produce items
- Status helpers use the effective reorder threshold

## Out of scope

- Lot-level expiration dating on receive (#1539 / #1237; contested receive
  stacks #670 / #1108–#1109)
- Shelf life days (#1117 / #1597), lead time / MOQ (#1116), pack rounding
  (#1106), purchase-unit ops (#1239)
- Purchase approval or supplier-send authority
- Supplier delivery schedules (#1120)

## Alone-OK

Item-level reorder buffer policy is orthogonal to open lot-dating and contested
receive stacks. Soft-additive with inventory-detail / i18n / policy-patch tips
(including shelf-life #1597).

## Verification

- `npm run typecheck`
- Focused `tests/inventorySafetyStockPolicy.test.ts`
- Assertion call sites counted from source: **28**
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- pgTAP source at `supabase/tests/database/inventory_safety_stock.test.sql`
  (plan=5 from assertion call sites)

Close #1118 when merged.
