# Supplier order sent_by⇒sent_at evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-supplier-order-sent-by-time-evidence-main`

## Gap

Soft status tips require `sent_by_user_id` / `sent_at` only when
`supplier_orders.status` is already `sent` or `completed`. Direct INSERT can
still mint `sent_by_user_id` without `sent_at` on `draft` (or any) rows.
Hosted mark-sent writers stamp actor and time together via UPDATE.
Dual of status⇒actor / status⇒time tips (#1318 / #1319); mirrors restaurant
memory and count-session actor⇒time tips (#1368 / #1369).

## Change

- Domain `validateSupplierOrderSentByTimeEvidence` → `missing_sent_at`
- Additive BEFORE INSERT tip only (no actor-implies-time CHECK)
- Exception: `Supplier order send time is required`
- pgTAP plan = 10 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1369, including #1318 / #1319. Soft contested
merge: those terminal fixtures already stamp matching times. Null-actor inserts
and mark-sent UPDATEs remain allowed.

## Verification

- `npm run typecheck`: passed
- focused sent-by-time suite: 4/4 passed
- `npm test`: 687 total / 680 pass / 0 fail / 7 cancelled
- `npm run security:static`: passed
- `npm run security:backend`: passed
- `npm run design:static`: passed
- Docker unavailable for `npm run supabase:test` in this environment
