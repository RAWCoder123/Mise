# Supplier delivery schedule soft-seq ready cut

Date: 2026-12-12  
Branch: `cursor/mise-supplier-delivery-schedule-soft-seq-ready`  
Soft-seq of alone-OK **#1602** / draft **#1120** onto tip **#1715**
(`cursor/mise-reject-noop-stockout-soft-seq-ready` @ `f9c29433`)

## Problem

Suppliers had no durable delivery weekdays or order cutoff. Coverage-based
recommendations could miss the next truck even when managers already know the
schedule. Alone-OK #1602 collided with tip migration timestamp
`20261105210000_reject_far_past_inventory_events.sql`.

## Change

- Soft-seq ready cut stacked on tip #1715 inventory prediction / waste /
  lead-time / shelf-life / safety-stock / on-hand valuation / reject-noop stack
- Migration renamed to `20261110190000_supplier_delivery_schedule.sql`
- Operational signals keep tip safety-stock → delivery-window → lead-time
  messaging priority while elevating Good/Watch coverage that misses the next
  configured truck
- Settings → Suppliers editors, demo/hosted planning `supplierSchedules`, and
  focused domain + recipient tests retained from #1602

## Supersedes

- Draft #1120
- Alone-OK #1602

Do not also merge those PRs; close them when this soft-seq PR merges.

## Out of scope

- Contested receive stacks (#670 / #1108–#1109)
- Receipt expiration (#1237 / #1539)
- Purchase approval or supplier-send authority changes

## Verification

- `npm run typecheck` — passed
- focused `tests/supplierDeliverySchedule.test.ts` + `tests/supplierRecipients.test.ts` — 10/10
- `npm test` — 824 total / 817 pass / 0 fail / 7 cancelled (inherited withTimeout)
- Hosted provider-mapping assertion kept green by UUID restaurant fixture + suppliers row
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed
- pgTAP plan=12 derived from assertion call sites in
  `supabase/tests/database/supplier_delivery_schedule.test.sql`
