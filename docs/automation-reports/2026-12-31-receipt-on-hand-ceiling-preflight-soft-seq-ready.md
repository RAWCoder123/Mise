# Soft-seq: Receipt on-hand ceiling preflight (2026-12-31 19:00Z)

## Summary

Soft-seq draft **#387** onto tip **#1962** (waste on-hand preflight).
Stops opaque RPC / demo outbox-retry failures when a receipt would push projected
on-hand above the hosted 1e6 native ceiling by checking hosted conversion math
client-side, mapping hosted/demo projection failures by event type, and showing
remaining purchase-unit capacity in EN/ES/zh-Hans.

## Soft contested

Keep tip soft-refresh / draft-preserve / MISE-004B / membershipless account
deletion / Terms / Privacy / Support URL fail-closed / hosted password reset /
post-setup inventory item create / waste on-hand floor preflight / tip
purchase-unit operator quantity path / tip flush-result specialized rejects /
tip long `rejectionReason` allowlist order (on-hand matcher after tip
magnitude/scale/generic quantity pins).

## Tip adaptation (not in original #387)

- Tip collects receipt in purchase/native `item.unit`; convert with
  `quantity * conversion` before `checkIncreasingInventoryFitsOnHand`.
- Remaining capacity copy uses purchase units
  (`remainingCanonical / conversion` + `item.unit`), not canonical g/ml/each
  labels from the draft-era screen.
- Flush-result inserts `exceeds_on_hand_ceiling` beside tip's existing
  canonical-conversion, future-dated, and insufficient-on-hand specialized
  rejects.
- Transport on-hand matcher stays after tip quantity pins; `eventType` now
  distinguishes floor vs ceiling vs neutral `on_hand_out_of_limits`.
- Demo ceiling reject returns terminal `exceeds_on_hand_ceiling` (tip already
  returned terminal `insufficient_on_hand` for the floor).

## Implemented (from #387)

- Domain: increase helpers + `onHandLimitRejectionReason` on tip floor guard
- Inventory detail Receive + Log Delivery preflight + flush copy
- Hosted RPC `22023` on-hand → eventType-aware terminal reason
- Demo `recordInventoryEvent` ceiling path settles without throw
- i18n EN / ES / zh-Hans + queue reason codes

## Verification

- `npm run typecheck`
- focused invent pins (`inventoryOnHandGuard`, ceiling UI pins, transport)
- invent assert call sites from source for UI pin tests
- `npm test`
- `npm run security:static` / `security:backend` / `design:static`

## Notes

- Supersedes draft **#387** — do not also merge #387.
- Suggested merge: … → **#1961** → **#1962** → this PR.
- Classification remains **controlled pilot-ready**.
