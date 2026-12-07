# Security-static restaurant-owned table parity (2026-12-07)

Ready re-cut of draft **#1122** onto `origin/main` @ `78da7376`.

## Problem

`scripts/security-backend.mjs` already treated ledger and recipe identity tables
(`purchase_lines`, `inventory_events`, count sessions/lines, POS/recipe mapping
tables, and peers) as restaurant-owned. `scripts/security-static.mjs` lagged
behind with a shorter `restaurantOwnedTables` set, so client repository
destructive-query scoping checks skipped those tables.

## Change

- Align `security-static.mjs` `restaurantOwnedTables` with the backend inventory
  (39 tables).
- Fail closed in `tests/security.test.ts` when the two sets drift.

## Out of scope

- Landing open inventory/supplier stacks (#1100–#1121, #1539, #1239).
- Adding `purchase_decision_events` / `suppliers` (not yet in the backend owned set).
- Relativizing `purchase_lines_rls.test.sql` fixture dates.
- FEFO / zero-quantity / MOQ / lead-time tips already open.

## Alone-OK

No product UI, migration, or inventory-detail conflicts. Soft-additive with all
open ready-cut stacks (#1597–#1604, #1539, #1239, #1119, #1116).

## Verification

- `npm run typecheck`
- focused `tests/security.test.ts`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
