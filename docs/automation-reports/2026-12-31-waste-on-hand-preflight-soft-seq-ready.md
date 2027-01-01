# Soft-seq: Waste on-hand preflight (2026-12-31 18:00Z)

## Summary

Soft-seq draft **#383** onto tip **#1961** (post-setup inventory item create).
Stops opaque RPC / demo outbox-retry failures when waste exceeds current on-hand
by checking hosted conversion math client-side, mapping hosted/demo projection
failures to terminal `insufficient_on_hand`, and showing available purchase-unit
quantity in EN/ES/zh-Hans.

## Soft contested

Keep tip Inventory/Insights/Orders/Settings/Gmail/POS soft-refresh + inventory
count/detail + Recipes draft preserve / MISE-004B / membershipless account
deletion / Terms / Privacy / Support URL fail-closed / hosted password reset /
post-setup inventory item create / tip purchase-unit operator quantity path /
tip staff-waste + station attribution + waste reason / tip flush-result reason
priority for canonical conversion and future-dated rejects / tip long
`rejectionReason` allowlist order.

## Tip adaptation (not in original #383)

- Tip collects waste in purchase/native `item.unit`; convert with
  `quantity * conversion` before `checkDecreasingInventoryFitsOnHand`.
- Available copy uses purchase units (`availableCanonical / conversion` +
  `item.unit`), not canonical g/ml/each labels from the draft-era screen.
- Flush-result inserts `insufficient_on_hand` beside tip's existing
  canonical-conversion and future-dated specialized rejects.
- Transport matcher placed ahead of tip generic `quantity` matcher; receipt
  ceiling differentiation remains deferred to draft **#387**.

## Implemented (from #383)

- Domain: `services/domain/inventoryOnHandGuard.ts`
- Inventory detail waste preflight + flush copy
- Hosted RPC `22023` on-hand → terminal `insufficient_on_hand`
- Demo `recordInventoryEvent` returns rejected instead of throwing
- i18n EN / ES / zh-Hans + queue reason code

## Verification

- `npm run typecheck`
- focused invent pins (`inventoryOnHandGuard`, UI pins, transport)
- invent assert call sites from source for UI pin tests
- `npm test`
- `npm run security:static` / `security:backend` / `design:static`

## Notes

- Supersedes draft **#383** — do not also merge #383.
- Suggested merge: … → **#1960** → **#1961** → this PR.
- Next soft-seq candidate after this tip: draft **#387** receipt on-hand ceiling
  preflight (depends on this floor mapping).
- Classification remains **controlled pilot-ready**.
