# Soft-seq ready cut: supplier_items verified_at evidence

Date: 2026-12-26  
Stacked on tip **#1832** @ `d070a2cd`  
Branch: `cursor/mise-supplier-item-verified-at-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1634** (draft **#1314**)

## Gap

`supplier_items.verified_at` is nullable so draft / rejected / expired
inserts legitimately leave it null until a later verification UPDATE
stamps the timestamp. Account-deletion anonymization clears only
`verified_by` (`ON DELETE SET NULL`) and preserves `verified_at`. Direct
inserts can still mint a verified claim with `verified_at` null — a
verification that Activity / audit analysis cannot place in time.

## Change

- Domain helper `validateSupplierItemVerifiedAtEvidence`
  (`missing_verified_at`)
- Additive migration renamed
  `20261208140000` → `20261210780000_supplier_item_verified_at_evidence.sql`
  past tip ingredient-substitution verified_by evidence `20261210770000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK (preserves draft inserts, verification
  UPDATEs, and account-deletion anonymization; orthogonal to companion
  verified_by actor tip #1633)
- Does not rewrite any verify writer
- Null verified_at reject stamps `verified_by` for Alone-OK with companion
  #1633 when that tip later soft-seqs
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `f8d0a580` onto tip **#1832** was clean.

- Tip `tenant_isolation` supplier_items INSERT fixtures omit
  `verification_status` (default draft) — soft contested, Alone-OK
- Tip has no competing `supplier_items` BEFORE INSERT tip
- Verification UPDATEs left alone (INSERT-only tip)
- Account-deletion anonymization UPDATEs left alone
- Orthogonal to tip stacks through #1832 (ingredient-substitution
  verified_by / verified_at, purchase-order submitted_at, setup-attachment
  created_by, autonomy-rule updated_by / created_by, supplier-order
  sent_by / sent_at, supplier delivery verified_by, mise_actions /
  activity / sales_imports / count-session / outreach / recipe evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **28**; pgTAP plan **9**
- focused suite — **4/4** passed
- `npm test` — **1316** total / **1309** pass / **0** fail / **7** cancelled (inherited recalculationCycles)
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1634 / #1314** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
