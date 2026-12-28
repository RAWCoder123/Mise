# Inventory lead time and minimum order quantity (ready-cut)

Date: 2026-12-07  
Branch: `cursor/mise-inventory-lead-time-moq-ready`  
Source draft: #1116 (`cursor/mise-inventory-lead-time-moq-main` @ `c1ed9ee7`)

## Problem

Purchase recommendations restored to par from reorder threshold alone. Catalog pack
rounding (#1106) closed case-size accuracy, but inventory items still had no durable
supplier lead time or minimum order quantity, so Mise could recommend too late or
below a vendor’s real MOQ.

## Change

Ready re-cut of draft **#1116** onto `origin/main` @ `78da7376`.

- Additive migration `20261105170000_inventory_lead_time_and_moq.sql`
  - `inventory_items.lead_time_days` (integer 0–365, default 0)
  - `inventory_items.minimum_order_quantity` (numeric 0–1_000_000, default 0)
  - Extends `private.service_update_inventory_and_signals` policy patch allowlist
- Domain helpers in `services/domain/inventoryOrderPolicy.ts`
  - MOQ raises a positive shortfall only; never invents an order from MOQ alone
  - Coverage at or below lead time raises a reorder recommendation
- Wired through operational signals, inventory predictions, Edge patch validation,
  inventory detail settings (EN/ES/zh-Hans), and demo defaults for a few items

## Out of scope

- Expiration dating on receive (touches open receive stack #1109/#1111 / ready #1539)
- Pack-quantity rounding (owned by open #1106)
- Changing purchase approval or supplier-send authority
- Stockout probability surface (#1125) — separate tip

## Alone-OK

Soft-additive with open ready-cut stacks (#1597–#1605, #1539, #1125). Expect ordinary
i18n / inventory-detail / signal merge conflicts if landing beside shelf-life,
safety-stock, or stockout-probability cuts; no shared migration timestamp.

## Verification

- Focused `tests/inventoryOrderPolicy.test.ts`
- `tests/serviceInventoryPolicyOnlyPatches.test.ts` updated to current migration
- `npm run typecheck`
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker pgTAP source at `supabase/tests/database/inventory_lead_time_moq.test.sql`
  (not executed when Docker unavailable)

## Deploy

Apply additive migration `20261105170000_inventory_lead_time_and_moq.sql` before
relying on hosted lead-time/MOQ policy patches. Close #1116 when this ready-cut merges.
