# Soft-seq ready cut: supplier-order sent_by evidence

Date: 2026-12-26  
Stacked on tip **#1826** @ `63194f5b`  
Branch: `cursor/mise-supplier-order-sent-by-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1640** (draft **#1318**)

## Gap

`supplier_orders.sent_by_user_id` is nullable so drafts can omit the sender
until a later send/complete UPDATE. The existing
`supplier_orders_email_delivery_check` only requires send attribution when
`email_provider` is set, so direct / SECURITY DEFINER inserts can still mint
terminal statuses with `email_provider` null and `sent_by_user_id` null.
Client and service_role DML are already revoked.

## Change

- Domain helper `validateSupplierOrderSentByEvidence` (`missing_sent_by_user_id`)
- Additive migration renamed
  `20261208200000` → `20261210720000_supplier_order_sent_by_evidence.sql`
  past tip supplier-order sent_at evidence `20261210710000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL / status-implies-actor
  CHECK (preserves draft inserts and mark-sent UPDATEs)
- Does not rewrite supplier-order writers
- Null-sent_by reject probes stamp `sent_at` so the suite stays Alone-OK
  beside sibling sent_at tip (#1641 / soft-seq **#1826** / draft **#1319**)
- Tip sibling sent-order INSERT fixtures in provenance + receipt-source
  allowlist suites already carry `sent_at` + `sent_by_user_id` from tip
  **#1826** soft-seq — no additional fixture stamps required
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `c2ddd97d` onto tip **#1826** was clean.

- Tip sibling `supplier_orders` INSERT fixtures with `status='sent'` already
  stamped by #1826 soft-seq for Alone-OK with this tip
- Leave draft INSERT fixtures and mark-sent UPDATEs alone (INSERT-only tip)
- Orthogonal to tip stacks through #1826 (sent_at / autonomy-rule created_by /
  supplier delivery verified_by / mise_actions decision actor / activity
  resolution / mise_actions executed_at/failure/rollback / sales_imports /
  count-session / outreach / recipe / OAuth evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **31**; pgTAP plan **9**
- focused suite — **4/4** passed
- `npm test` — **1292** total / **1285** pass / **0** fail / **7** cancelled
  (inherited `recalculationCycles` event-loop cancellations; not introduced by
  this tip)
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1640 / #1318** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
