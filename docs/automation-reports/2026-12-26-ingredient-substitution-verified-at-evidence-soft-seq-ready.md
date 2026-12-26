# Soft-seq ready cut: ingredient_substitutions verified_at evidence

Date: 2026-12-26  
Stacked on tip **#1830** @ `eee334a4`  
Branch: `cursor/mise-ingredient-substitution-verified-at-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1636** (draft **#1312**)

## Gap

`ingredient_substitutions.verified_at` is nullable so draft / rejected /
expired rows legitimately leave it null until a later verification UPDATE
stamps the timestamp. Account-deletion anonymization clears only
`verified_by` (`ON DELETE SET NULL`) and preserves `verified_at`. Direct
inserts can still mint a verified claim with `verified_at` null — a
verification that Activity / audit analysis cannot place in time.

## Change

- Domain helper `validateIngredientSubstitutionVerifiedAtEvidence`
  (`missing_verified_at`)
- Additive migration renamed
  `20261208160000` → `20261210760000_ingredient_substitution_verified_at_evidence.sql`
  past tip purchase-order submitted_at evidence `20261210750000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK (preserves draft inserts and verification
  UPDATEs; orthogonal to companion verified_by tip #1635)
- Does not rewrite any verify writer
- Null verified_at reject stamps `verified_by` for Alone-OK with #1635
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `e3f3197e` onto tip **#1830** was clean.

- Tip has no `ingredient_substitutions` INSERT fixtures in
  `tenant_isolation` (table listed for isolation only)
- Tip has no competing `ingredient_substitutions` BEFORE INSERT tip
- Verification UPDATEs left alone (INSERT-only tip)
- Account-deletion anonymization UPDATEs left alone
- Orthogonal to tip stacks through #1830 (purchase-order submitted_at,
  setup-attachment created_by, autonomy-rule updated_by / created_by,
  supplier-order sent_by / sent_at, supplier delivery verified_by,
  mise_actions / activity / sales_imports / count-session / outreach /
  recipe evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **28**; pgTAP plan **9**
- focused suite — **4/4** passed
- `npm test` — **1308** total / **1301** pass / **0** fail / **7** cancelled (inherited recalculationCycles)
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1636 / #1312** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
