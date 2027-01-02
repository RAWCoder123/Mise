# Far-past inventory ledger effective_at soft-seq ready (2026-12-11 10:00Z)

## Ready cut

- Draft tip: #373 (`cursor/mise-product-inspection-4405` @ `2b36bf82`)
- Ready PR branch: `cursor/mise-reject-far-past-ledger-soft-seq-ready`
- Soft-seq base: #1701 (`cursor/mise-reject-zero-quantity-ledger-soft-seq-ready` @ `487f7eaf`)
- Supersedes: draft #373 (do not also merge that draft; close when this ready PR merges)
- Alone-OK vs contested receive #670/#1108–#1109; soft-additive with zero-quantity, station transfer, and future-dated ledger guards

## Behavior

Rejects `inventory_events.effective_at` older than 90 days relative to the accept / server clock:

- Domain `acceptInventoryEvent` → `effective_at_too_old`
- Operator validation → `Enter a more recent inventory time.`
- Transport maps the hosted exception to terminal outbox reason `effective_at_too_old`
- Additive BEFORE INSERT trigger `private.reject_far_past_inventory_event`
  (`20261105210000_reject_far_past_inventory_events.sql`, renamed from draft
  `20260903160000` so it sorts after tip `20261105200000` zero-quantity)

90 days remains wider than purchase-authority count freshness (36 hours) and
distinct from the 2-minute future skew guard.

## Conflict resolve / recon

- Kept tip zero-quantity domain/transport/tests alongside far-past assertions
- Transport checks far-past message tokens before the generic `quantity` matcher
  and before/alongside zero-quantity mapping
- Migration timestamp moved to `20261105210000` to avoid colliding with merged
  MISE-004C `20260903120000` and to sequence after the soft-seq tip migrations
- Wall-clock validation fixtures in `inventoryOperationValidation` and
  `deviceInventoryOutbox` tests now use relative recent timestamps so they stay
  inside the 90-day lookback (July 2026 fixtures are >90 days from Dec 2026)

## Verification

- `npm run typecheck` pass
- focused ledger/transport/migration/validation/outbox: 24/24
- `npm test` — 753 total / 746 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` pass
- `npm run security:backend` pass

## Out of scope

- Future-dated rejection of every type (#367 / #1121 / #1604)
- Contested receive discrepancy / durable order-line stacks (#670 / #1108–#1109)
- Inventing MOQ / lead_time / expiration
