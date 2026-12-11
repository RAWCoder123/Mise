# Reject zero-quantity inventory ledger movements (2026-11-05)

## Summary

Inventory ledger movements other than count, stockout, and station transfer must change on-hand quantity. Zero-quantity receipt, waste, usage, adjustment, and correction rows are rejected in domain accept and by an additive BEFORE INSERT trigger so noop history cannot pollute the append-only ledger.

Station transfers remain quantity 0 so restaurant on-hand projection cannot inflate; that contract is enforced by `private.enforce_transfer_event_invariants` from the storage-locations tip and is explicitly exempted here.

## Changes

- Domain `acceptInventoryEvent` returns `zero_quantity_not_allowed` for zero-quantity non-count/non-stockout/non-transfer events
- Transport maps the hosted exception to the same terminal reason (ahead of the generic quantity matcher)
- Additive migration `20261105200000_reject_zero_quantity_inventory_events.sql` with NOT VALID CHECK + BEFORE INSERT trigger
- Dedicated pgTAP + static migration pins
- Does not redeclare `record_inventory_event`; zero counts, explicit stockouts, and quantity-0 transfers remain valid

## Why

Operator validation already blocked zero receipt/waste in some UI paths, but hosted RPC, outbox, and demo accept still allowed quantity = 0 for movement types. Those rows do not move on-hand yet waste idempotency keys, activity, and waste analysis. Fresh tip re-evaluates historical #374 against current `origin/main` (MISE-005A) with a post-004C migration timestamp.

## Soft-seq recon (2026-12-11)

Draft #1119 rejected zero-quantity transfers. The storage-locations tip (#1697 / included in #1700) requires `event_type=transfer` rows to use quantity 0. Soft-seq onto #1700 therefore exempts transfer in domain, CHECK, trigger, and pgTAP so station transfers keep working.

## Verification

- `npm run typecheck`
- Focused ledger / transport / migration tests
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- pgTAP source at `supabase/tests/database/inventory_event_zero_quantity.test.sql`

## Deploy

Apply additive migration `20261105200000_reject_zero_quantity_inventory_events.sql` before relying on hosted zero-quantity rejection.
