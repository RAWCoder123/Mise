# Ready cut: supplier-order sent_by INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-supplier-order-sent-by-evidence-ready`  
Ready re-cut of draft **#1318**

## Gap

`supplier_orders.sent_by_user_id` is nullable so draft rows can omit the
sender until a later send/complete UPDATE. The existing
`supplier_orders_email_delivery_check` only requires `sent_by_user_id` when
`email_provider` is set. Direct / SECURITY DEFINER inserts can still mint
`status = 'sent'` or `status = 'completed'` with `email_provider` null and
`sent_by_user_id` null, so Activity / audit analysis cannot pin the send
claim to an operator. Client and service_role DML are already revoked.

## Change

- Domain helper `validateSupplierOrderSentByEvidence`
  (`missing_sent_by_user_id`)
- Additive migration
  `20261208200000_supplier_order_sent_by_evidence.sql`
  (forward-dated past `20261208190000` autonomy-rule updated_by tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-actor CHECK (preserves draft inserts and mark-sent UPDATEs)
- Does not rewrite any supplier-order writer
- pgTAP plan=9 from assertion call sites
- Terminal reject and attributed inserts stamp `sent_at` so the suite stays
  Alone-OK beside sibling sent_at tip (#1319)

## Alone-OK

Ready re-cut of draft **#1318** onto `origin/main` @ `78da7376`. Orthogonal to
tip stacks #1263–#1317 / ready cuts through #1639, purchase-order submitted_at
tip (#1637 / #1315), and supplier-order locale / cntrl pins. Soft-sequential
with sibling sent_at tip (#1319): this ready cut stamps `sent_at` on terminal
probes; when ready-cutting #1319, stamp `sent_by_user_id` on null-sent_at
reject probes. Existing `supplier_send_integrity` legacy sent fixture already
stamps `sent_by_user_id`.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 687 total / 680 pass / 0 fail / 7 cancelled (inherited
  recalculation timeout cancellations; all 4 new tip tests passed)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1318**.

Deploy the additive migration before hosted use.
