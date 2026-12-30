# Soft-seq: supplier order sent-by⇒time evidence

Date: 2026-12-30 07:00Z  
Branch: `cursor/mise-supplier-order-sent-by-time-soft-seq-ready`  
Stacked on tip: **#1926** @ `a0783550`  
Alone-OK / main tip superseded: **#1370**

## Change

Fail closed when `supplier_orders` INSERTs stamp `sent_by_user_id` without
`sent_at`, while leaving null-actor inserts and mark-sent UPDATEs allowed.

- Domain: `missing_sent_at`
- Additive BEFORE INSERT tip only (intentionally **no** actor-implies-time CHECK)
- Exception: `Supplier order send time is required`
- Migration `20261130020000` → `20261211730000` past tip recipe-version
  verified time-actor evidence `20261211720000`
- Cherry-pick of `0d453456` clean; soft contested: none
- Soft additive with supplier-order status tips already on tip
  (`20261210710000` sent_at / `20261210720000` sent_by) and companion
  time⇒actor tip **#1918** (`20261211640000`)

## Tip coexistence

Companion dual tip **#1918** / alone-OK **#1527** / draft **#1371** previously
noted that #1370's leave-alone for time-without-actor INSERT would need
updating when both tips land. With this tip on the stack that leave-alone is
no longer true, so this tip's pgTAP now expects `Supplier order sender is
required` for that soft-null (tip-coexistence update). Tip **#1918**'s pgTAP
did not carry a mirrored actor-without-time leave-alone; actor-without-time
rejection is covered by this tip's dedicated probes. Both-null inserts and
mark-sent UPDATEs remain allowed. This tip's pgTAP remains `plan(10)` after
the coexistence update; focused TS coverage matches the coexistence
description.

## Verification

- Assertion call sites from source (pgTAP `is|isnt|ok|matches|has_function`): **10**; `plan(10)` matches
- Dedicated `supplierOrderSentByTimeEvidence` suite **4/4**
- Related `supplierOrderSentAt*` + `supplierOrderSentBy*` + `supplierOrderSentByTime*` **16/16**
- `npm test` **1798** / **1798** pass / 0 fail / 0 cancelled (tip #1926 recorded 1794; +4 dedicated)
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test`; plan=10 committed from assertion call sites

## Merge

Suggested order: … → **#1926** → this PR.  
Supersedes **#1370** — close it when this merges; do not also merge #1370.
