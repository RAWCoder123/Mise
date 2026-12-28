# Soft-seq ready cut: supplier_items verified_by evidence

Date: 2026-12-26  
Stacked on tip **#1833** @ `656bf897`  
Branch: `cursor/mise-supplier-item-verified-by-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1633** (draft **#1313**)

## Gap

`supplier_items.verified_by` is nullable so draft / rejected / expired
inserts legitimately leave it null until a later verification UPDATE
stamps the actor. Account-deletion anonymization clears only
`verified_by` (`ON DELETE SET NULL`) and preserves operational history.
Direct inserts can still mint a verified claim with `verified_by` null —
a verification that Activity / audit analysis cannot pin to an operator.

## Change

- Domain helper `validateSupplierItemVerifiedByEvidence`
  (`missing_verified_by`)
- Additive migration renamed
  `20261208130000` → `20261210790000_supplier_item_verified_by_evidence.sql`
  past tip supplier-item verified_at evidence `20261210780000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-actor CHECK (preserves draft inserts, verification
  UPDATEs, and account-deletion anonymization; orthogonal to companion
  verified_at time tip already on tip as #1833)
- Does not rewrite any verify writer
- Null verified_by reject stamps `verified_at` for Alone-OK with tip
  companion #1833
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `a37bac75` onto tip **#1833** was clean.

- Tip `tenant_isolation` supplier_items INSERT fixtures omit
  `verification_status` (default draft) — soft contested, Alone-OK
- Tip already has companion `supplier_items` BEFORE INSERT tip
  (`supplier_items_verified_at_evidence` from #1833) — orthogonal second
  trigger on the same table; Alone-OK because null verified_by reject
  stamps verified_at and attributed accept stamps both
- Verification UPDATEs left alone (INSERT-only tip)
- Account-deletion anonymization UPDATEs left alone
- Orthogonal to tip stacks through #1833 (supplier-item verified_at,
  ingredient-substitution verified_by / verified_at, purchase-order
  submitted_at, setup-attachment created_by, autonomy-rule updated_by /
  created_by, supplier-order sent_by / sent_at, supplier delivery
  verified_by, mise_actions / activity / sales_imports / count-session /
  outreach / recipe evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **27**; pgTAP plan **9**
- focused suite — **4/4** passed
- `npm test` — **1320** total / **1313** pass / **0** fail / **7** cancelled (inherited recalculationCycles)
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1633 / #1313** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
