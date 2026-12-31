# Soft-seq: supplier order sent_at⇒sent_by actor evidence

Date: 2026-12-29 22:00Z  
Branch: `cursor/mise-supplier-order-sent-at-actor-soft-seq-ready`  
Stacked on tip: **#1917** @ `3c9d3595`  
Alone-OK / main tip superseded: **#1527** (ready re-cut of **#1371**)

## Change

Fail closed when `supplier_orders` INSERTs stamp `sent_at` without
`sent_by_user_id`, while leaving null-time inserts and mark-sent UPDATEs
allowed.

- Domain: `missing_sent_by_user_id`
- Additive BEFORE INSERT tip only (intentionally **no** time-implies-actor CHECK)
- Exception: `Supplier order sender is required`
- Migration `20261130030000` → `20261211640000` past tip restaurant memory
  decision time-actor `20261211630000`
- Cherry-pick of `9995686e` clean; soft contested: none
- Soft additive with supplier-order status tips already on tip
  (`20261210710000` sent_at / `20261210720000` sent_by)
- Companion actor⇒time tip **#1370** is not on tip; when both land, #1370's
  "time without actor remains allowed" assertion needs updating

## Verification

- Assertion call sites from source (pgTAP `is|isnt|ok|matches|has_function`): **10**; `plan(10)` matches
- Dedicated `supplierOrderSentAtActorEvidence` suite **4/4**
- Related `supplierOrderSentAt*` + `supplierOrderSentBy*` **12/12**
- `npm test` **1762** / **1762** pass / 0 fail / 0 cancelled (tip #1917 was 1758; +4 dedicated)
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test`; plan=10 committed from assertion call sites

## Merge

Suggested order: … → **#1917** → this PR.  
Supersedes **#1527/#1371** — close those when this merges; do not also merge #1527.
