# Reject no-op inventory stockouts (2026-11-10)

Ready re-cut of draft **#1240** onto `origin/main` @ `78da7376` (2026-12-06 19:00Z cron).

## Problem

Stockout ledger rows always post `quantity = 0` and project on-hand to zero. When `inventory_items.current_quantity` is already zero, a second stockout appends a no-op history row, wastes idempotency keys, and confuses activity/audit trails.

## Change

- Domain: `rejectNoOpStockoutReason` / `NOOP_STOCKOUT_MESSAGE` in `services/domain/stockoutNoOpGuard.ts`
- Demo: `recordInventoryEvent` returns terminal `{ status: "rejected", reason: "noop_stockout" }` so the device outbox settles instead of retrying
- Transport: hosted `22023` message maps to `noop_stockout` ahead of the generic quantity matcher
- Hosted: additive BEFORE INSERT trigger `private.reject_noop_stockout_inventory_event` (does not redeclare `record_inventory_event`)

## Alone-OK

Orthogonal to open receipt-expiration (#1539 / #1237), contested receive stacks (#670 / #1108–#1109), and transfer FK (#1100 / #1556). Soft-additive with inventory source/reason allowlist ready tips (#1540–#1558): migration timestamp `20261110180000` precedes those Nov-25 migrations and does not redeclare shared RPCs.

## Out of scope

- Stockout confirmation UI (#389)
- Structured stockout reason codes (#366)
- Server-stamp prior on-hand metadata (#391)
- Zero-quantity non-stockout movement rejection (#1119/#374)
- Inventory detail UI / i18n preflight (flush already surfaces the rejection message)
- FEFO consume (still blocked on unmerged #1539)

## Verification

- Focused: `tests/stockoutNoOpGuard.test.ts`, `tests/inventoryEventNoopStockoutMigration.test.ts`, `tests/inventoryEventTransport.test.ts`
- `npm run typecheck`
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`

## Notes

- Close #1240 when merged
