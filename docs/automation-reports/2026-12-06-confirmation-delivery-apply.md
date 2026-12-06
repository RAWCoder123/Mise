# Apply supplier confirmation delivery dates (2026-12-06)

Ready re-cut of draft #352 (`801015c3`) onto current `origin/main`
(`78da7376`) for merge-queue consideration. Close #352 when this merges.

## Summary
Managers can apply an acknowledged/changed supplier confirmation's
`expected_delivery_at` onto a **sent** order's `delivery_date` so Home/Today
overdue and receive planning stop using a stale promised date.

## Why
`#336` records confirmations (including reschedules) but does not write the
confirmed date onto `supplier_orders`. `#294` only edits draft dates;
`update_supplier_order_draft` rejects sent orders.

## Implementation
- Domain helpers: propose/select apply candidates; refuse cross-tenant, non-sent,
  rejected/unverified, missing/invalid timestamps, and already-applied dates.
- Additive RPC `apply_supplier_confirmation_delivery_date` (owner/admin/manager,
  `auth.uid()`), restaurant-timezone calendar conversion, activity + audit evidence.
- Demo seed confirmation on the default sent Pantry order; demo/hosted repository
  parity; Orders detail CTA when a candidate exists.
- EN / ES / zh-Hans copy.

## Alone-OK
Orthogonal to delivery-evidence timezone fail-closed (#1572 / #1010), Orders
sent-lane badges (#1571), purchase-line ready queue, FEFO (#1539), and contested
receive stacks. Does not invent confirmation timestamps; only applies existing
acknowledged/changed evidence onto sent orders.

## Notes
- Hosted tenants need the additive migration deployed before the apply RPC works.
- Recording confirmations remains `#336` / service-role integration path; this tip
  only applies dates from existing confirmation evidence.
- Leaves Orders detail delivery-evidence `receivedAt` timezone inventing to #1572.
