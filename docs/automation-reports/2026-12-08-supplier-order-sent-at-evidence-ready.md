# Ready cut: supplier-order sent_at INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-supplier-order-sent-at-evidence-ready`  
Ready re-cut of draft **#1319**

## Gap

`supplier_orders.sent_at` is nullable so draft rows can omit the send
timestamp until a later send/complete UPDATE. The existing
`supplier_orders_email_delivery_check` only requires `sent_at` when
`email_provider` is set. Direct / SECURITY DEFINER inserts can still mint
`status = 'sent'` or `status = 'completed'` with `email_provider` null and
`sent_at` null, so Activity / audit analysis cannot place the send claim in
time. Client and service_role DML are already revoked.

## Change

- Domain helper `validateSupplierOrderSentAtEvidence`
  (`missing_sent_at`)
- Additive migration
  `20261208210000_supplier_order_sent_at_evidence.sql`
  (forward-dated past `20261208200000` supplier-order sent_by tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK (preserves draft inserts and mark-sent UPDATEs)
- Does not rewrite any supplier-order writer
- pgTAP plan=9 from assertion call sites
- Terminal reject probes stamp `sent_by_user_id` so the suite stays
  Alone-OK beside sibling sent_by tip (#1640 / #1318)

## Alone-OK

Ready re-cut of draft **#1319** onto `origin/main` @ `78da7376`. Orthogonal to
tip stacks #1263–#1318 / ready cuts through #1640, purchase-order submitted_at
tip (#1637 / #1315), and supplier-order locale / cntrl pins. Soft-sequential
with sibling sent_by tip (#1640): this ready cut stamps `sent_by_user_id` on
null-sent_at reject probes; #1640 stamps `sent_at` on null-sent_by reject
probes. Existing `supplier_send_integrity` legacy sent fixture already stamps
`sent_at`.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 687 total / 680 pass / 0 fail / 7 cancelled (inherited
  recalculation timeout cancellations; all 4 new tip tests passed)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1319**.

Deploy the additive migration before hosted use.
