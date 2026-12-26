# Soft-seq ready cut: supplier-order sent_at evidence

Date: 2026-12-26  
Stacked on tip **#1825** @ `b326ede7`  
Branch: `cursor/mise-supplier-order-sent-at-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1641** (draft **#1319**)

## Gap

`supplier_orders.sent_at` is nullable so drafts can omit the send timestamp
until a later send/complete UPDATE. The existing
`supplier_orders_email_delivery_check` only requires send time when
`email_provider` is set, so direct / SECURITY DEFINER inserts can still mint
terminal statuses with `email_provider` null and `sent_at` null. Client and
service_role DML are already revoked.

## Change

- Domain helper `validateSupplierOrderSentAtEvidence` (`missing_sent_at`)
- Additive migration renamed
  `20261208210000` → `20261210710000_supplier_order_sent_at_evidence.sql`
  past tip restaurant autonomy-rule created_by evidence `20261210700000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL / status-implies-timestamp
  CHECK (preserves draft inserts and mark-sent UPDATEs)
- Does not rewrite supplier-order writers
- Null-sent_at reject probes stamp `sent_by_user_id` so the suite stays
  Alone-OK beside sibling sent_by tip (#1640 / #1318)
- Soft-seq stamps tip sibling sent-order INSERT fixtures in
  `supplier_delivery_receipt_provenance` and
  `unsupported_inventory_receipt_source` with `sent_at` + `sent_by_user_id`
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `38f8d15a` onto tip **#1825** was clean.

- Tip sibling `supplier_orders` INSERT fixtures with `status='sent'` in
  provenance + receipt-source allowlist suites omitted `sent_at` — stamped
  with tenant manager and `now()`
- Leave draft INSERT fixtures and mark-sent UPDATEs alone (INSERT-only tip)
- Orthogonal to tip stacks through #1825 (autonomy-rule created_by /
  supplier delivery verified_by / mise_actions decision actor / activity
  resolution / mise_actions executed_at/failure/rollback / sales_imports /
  count-session / outreach / recipe / OAuth evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **31**; pgTAP plan **9**
- focused suite — **4/4** passed
- `npm test` — **1288** total / **1281** pass / **0** fail / **7** cancelled
  (inherited `recalculationCycles` event-loop cancellations; not introduced by
  this tip)
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1641 / #1319** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
