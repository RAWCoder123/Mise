# Soft-seq ready cut: supplier delivery verified_by evidence

Date: 2026-12-26  
Stacked on tip **#1823** @ `e193427b`  
Branch: `cursor/mise-supplier-delivery-verified-by-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1643** (draft **#1297**)

## Gap

`supplier_deliveries.verified_by` is nullable so account-deletion anonymization
can clear only the deleted operator's auth identity (`ON DELETE SET NULL`).
Hosted `public.record_supplier_delivery` already stamps `auth.uid()` into
`verified_by` on INSERT, but direct / `service_role` inserts can still mint
unattributable physical-receipt records with `verified_by = null`. Client DML
is already revoked; service_role / direct INSERT paths still reach the table.

## Change

- Domain helper `validateSupplierDeliveryVerifiedByEvidence`
  (`missing_verified_by`)
- Additive migration renamed
  `20261208230000` → `20261210690000_supplier_delivery_verified_by_evidence.sql`
  past tip mise_actions decision actor evidence `20261210680000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL / CHECK restore
  (preserves account-deletion anonymization UPDATEs)
- Does not rewrite `record_supplier_delivery`
- Sent `supplier_orders` fixtures stamp `sent_at` + `sent_by_user_id` so the
  suite stays Alone-OK beside #1640 / #1641
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `205a9e54` onto tip **#1823** was clean.

- Tip sibling `supplier_deliveries` INSERT fixtures in
  `supplier_delivery_receipt_provenance.test.sql` and
  `unsupported_inventory_receipt_source.test.sql` omitted `verified_by`;
  soft-seq stamps the tenant manager as `verified_by` so tip suites stay
  green under the tip
- Tip has no other `supplier_deliveries` INSERT fixtures
- Leave account-deletion anonymization UPDATEs alone (INSERT-only tip)
- Orthogonal to tip stacks through #1823 (mise_actions decision actor /
  activity resolution / mise_actions executed_at/failure/rollback /
  sales_imports / count-session / outreach / recipe / OAuth evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **24**; pgTAP plan **8**
- focused suite — **4/4** passed
- `npm test` — **1280** total / **1280** pass / **0** fail / **0** cancelled
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1643 / #1297** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
