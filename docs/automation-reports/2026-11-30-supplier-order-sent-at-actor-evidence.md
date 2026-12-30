# Supplier order sent_at⇒sent_by evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-supplier-order-sent-at-actor-evidence-main`

## Gap

Soft status tips require `sent_by_user_id` / `sent_at` only when
`supplier_orders.status` is already `sent` or `completed`. Direct INSERT can
still mint `sent_at` without `sent_by_user_id` on `draft` (or any) rows.
Hosted mark-sent writers stamp actor and time together via UPDATE.
Dual of status⇒actor / status⇒time tips (#1318 / #1319); companion dual of
actor⇒time tip (#1370).

## Change

- Domain `validateSupplierOrderSentAtActorEvidence` → `missing_sent_by_user_id`
- Additive BEFORE INSERT tip only (no time-implies-actor CHECK)
- Exception: `Supplier order sender is required`
- pgTAP plan = 10 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1370, including #1318 / #1319 / #1370. Soft
contested merge: terminal fixtures already stamp matching times; #1370's pgTAP
assertion that time-without-actor remains allowed will need updating when both
tips land. Null-time inserts and mark-sent UPDATEs remain allowed.

## Verification

- `npm run typecheck`: passed
- focused sent-at-actor suite: 4/4 passed
- `npm test`: 687 total / 680 pass / 0 fail / 7 cancelled
- `npm run security:static`: passed
- `npm run security:backend`: passed
- `npm run design:static`: passed
- Docker unavailable for `npm run supabase:test` in this environment
