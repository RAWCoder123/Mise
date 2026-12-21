# Bound inventory ledger quantity magnitude (2026-12-07)

Ready re-cut of draft **#371** onto `origin/main` @ `78da7376`.

## Completed
- Cap `inventory_events.quantity` at absolute magnitude `1_000_000` via table CHECK and BEFORE INSERT trigger so every write path (RPC, count approval, outbox) rejects oversized quantities.
- Mirror the same ceiling in domain `acceptInventoryEvent` (`quantity_too_large`) and shared `INVENTORY_EVENT_QUANTITY_MAX` / `operatingLimits.inventoryQuantity`.
- Map the hosted exception to `quantity_too_large` in outbox transport ahead of the generic quantity matcher.
- Add pgTAP + static migration pins so oversized direct RPC evidence fails closed.

## Why
Client validation already bounded quantities at 1_000_000, but authenticated ledger insert paths only rejected null/sign mismatches. With canonical-unit conversion, a direct caller could store hundreds of millions of grams while native on-hand stayed inside the projection ceiling; retained (`projection_applied = false`) rows skipped that ceiling entirely. Deliberately does not redeclare `record_inventory_event` so it composes with sibling ledger stacks.

## Verification
- `npm run typecheck`
- focused: `inventoryLedger`, `inventoryEventQuantityMagnitudeMigration`, `inventoryEventTransport`
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- `npm run supabase:test` (Docker-dependent)

## Notes
- Migration timestamp refreshed to `20261111120000` so it lands after current `origin/main` and beside open ledger trigger ready-cuts.
- Soft-additive vs #1604 / #1119 / #1539 / #1592 inventory ledger trigger stacks; expect plan-count rebase if those land first.
- Close #371 when merged.
