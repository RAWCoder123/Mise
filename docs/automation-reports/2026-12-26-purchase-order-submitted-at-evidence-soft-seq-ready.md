# Soft-seq ready cut: purchase_orders submitted_at evidence

Date: 2026-12-26  
Stacked on tip **#1829** @ `c62f0737`  
Branch: `cursor/mise-purchase-order-submitted-at-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1637** (draft **#1315**)

## Gap

`purchase_orders.submitted_at` is nullable so draft / cancelled rows
legitimately leave it null until a later submit or receive UPDATE stamps
the timestamp. Writers normally INSERT draft purchase orders and only
later UPDATE into `status = 'submitted'` / `'received'` with a stamped
`submitted_at`, but any INSERT that reaches the table can still mint a
terminal claim with `submitted_at` null. Client DML is already revoked;
service_role / direct INSERT paths still reach the table.

## Change

- Domain helper `validatePurchaseOrderSubmittedAtEvidence`
  (`missing_submitted_at`)
- Additive migration renamed
  `20261208170000` → `20261210750000_purchase_order_submitted_at_evidence.sql`
  past tip setup-attachment created_by evidence `20261210740000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK (preserves draft/cancelled inserts and
  submit UPDATEs)
- Does not rewrite any purchase writer
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `84802a58` onto tip **#1829** was clean.

- Tip `purchase_orders` INSERT fixtures in `tenant_isolation` are draft
  status — no additional `submitted_at` stamps required
- Tip has no competing `purchase_orders` BEFORE INSERT tip
- Submit UPDATEs left alone (INSERT-only tip)
- Orthogonal to tip stacks through #1829 (setup-attachment created_by,
  autonomy-rule updated_by / created_by, supplier-order sent_by /
  sent_at, supplier delivery verified_by, mise_actions / activity /
  sales_imports / count-session / outreach / recipe evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **31**; pgTAP plan **9**
- focused suite — **4/4** passed
- `npm test` — **1304** total / **1297** pass / **0** fail / **7** cancelled (inherited recalculationCycles)
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1637 / #1315** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
