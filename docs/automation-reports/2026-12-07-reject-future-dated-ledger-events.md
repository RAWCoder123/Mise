# Reject future-dated inventory ledger events (2026-12-07)

## Problem

Counts already failed closed when `effective_at` was more than two minutes ahead
of the server clock. Receipt, waste, usage, adjustment, transfer, stockout, and
correction rows could still project into on-hand from a fast device clock (or a
direct RPC), silently distorting inventory and purchase recommendations.

Draft #1121 already captured the fix on `origin/main` but remained draft-only.
An earlier tip (#367) used migration timestamp `20260903120000`, which collides
with the merged MISE-004C purchase-line ledger migration on `main`. This ready
cut keeps the post-004C additive timestamp `20261105220000`.

## Change

- Domain: reject future-dated non-count events with `future_dated_event`
  (counts keep `future_dated_count`)
- Migration: `20261105220000_reject_future_dated_inventory_events.sql`
- pgTAP + unit/migration pin tests
- Historical `reject_future_dated_inventory_count` function body broadened as an
  alias so residual references stay fail-closed
- Ready-cut hardening: domain unit loop also covers `correction`

## Out of scope

- Inventory policy tips #1116–#1120 / ready-cuts #1597–#1603
- Zero-quantity tip #1119
- Transport-reason mapping #1103
- Receipt expiration dating (#1237 / #1539)
- Purchase-unit operator quantities (#1239)
- Contested receive stacks (#670 / #1108–#1109)

## Verification

- `npm run typecheck` — passed
- Focused `tests/inventoryLedger.test.ts` + `tests/authoritativeInventoryCount.test.ts` — 47/47
- `npm test` — 685 total / 678 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- pgTAP source updated at `supabase/tests/database/inventory_event_ledger.test.sql`
  (**29** assertion call sites counted from source; plan=29; Docker unavailable
  in this environment)

## Notes

- Alone-OK on current `origin/main` (`78da7376`)
- Close #1121 and superseded #367 when merged
- Ordinary `inventoryLedger` merge conflicts possible with open reason/source
  allowlist and zero-quantity tip stacks
- Migration timestamp `20261105220000` sits after open ready migrations
  `20261105180000` / `20261105190000` / `20261105210000` without colliding
