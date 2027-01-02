# Reject future-dated inventory ledger soft-seq ready cut

Date: 2026-12-18  
Branch: `cursor/mise-reject-future-dated-ledger-soft-seq-ready`  
Soft-seq base: tip **#1717** (`cursor/mise-receipt-expiration-dating-soft-seq-ready` @ `c72b2ce1`)  
Supersedes: draft **#1121**, alone-OK **#1604**

## Gap

Counts already failed closed when `effective_at` was more than two minutes ahead
of the server clock. Receipt, waste, usage, adjustment, transfer, stockout, and
correction rows could still project into on-hand from a fast device clock (or a
direct RPC), silently distorting inventory and purchase recommendations.

## Change

- Domain: reject future-dated non-count events with `future_dated_event`
  (counts keep `future_dated_count`)
- Migration renamed to `20261110210000_reject_future_dated_inventory_events.sql`
  (alone-OK `20261105220000` collided with tip count-session authority)
- Historical `reject_future_dated_inventory_count` function body broadened as a
  compatibility alias
- Transport maps hosted future-clock `22023` messages ahead of generic matchers
- pgTAP plan=30 from assertion call sites (tip had plan/assert drift at 26/27;
  corrected while adding three future-dated proofs). Future count proof uses
  `service_role` insert with `approve_count_session` because tip RPC rejects
  count rows entirely.

## Soft-seq recon

Kept tip prediction facts + order-by/stockout/waste/put-away + lead-time/MOQ/
shelf-life/safety-stock + on-hand valuation + reject-noop + supplier delivery
schedules + receipt expiration dating. Did not wrap `record_inventory_event` /
`record_supplier_delivery`. Did not touch contested order-receive stacks
(#670 / #1108 / #1109).

## Verification

- `npm run typecheck` — passed
- focused `tests/inventoryLedger.test.ts` + `tests/authoritativeInventoryCount.test.ts` + `tests/inventoryEventTransport.test.ts` — 56/56
- `npm test` — 834 total / 827 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed
- Docker pgTAP source at `supabase/tests/database/inventory_event_ledger.test.sql`
  (plan=30 from assertion call sites)
