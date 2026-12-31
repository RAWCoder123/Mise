# Soft-seq ready cut: ingredient_substitutions verified_by evidence

Date: 2026-12-26  
Stacked on tip **#1831** @ `4376a839`  
Branch: `cursor/mise-ingredient-substitution-verified-by-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1635** (draft **#1309**)

## Gap

`ingredient_substitutions.verified_by` is nullable so draft / rejected /
expired rows legitimately leave it null until a later verification UPDATE
stamps the actor. Account-deletion anonymization clears only `verified_by`
(`ON DELETE SET NULL`) and preserves operational history. Direct inserts can
still mint a verified claim with `verified_by` null — a verification that
Activity / audit analysis cannot pin to an operator.

## Change

- Domain helper `validateIngredientSubstitutionVerifiedByEvidence`
  (`missing_verified_by`)
- Additive migration renamed
  `20261208150000` → `20261210770000_ingredient_substitution_verified_by_evidence.sql`
  past tip ingredient-substitution verified_at evidence `20261210760000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-actor CHECK (preserves draft inserts, verification UPDATEs,
  and account-deletion anonymization; orthogonal to companion verified_at tip
  already on tip #1831)
- Does not rewrite any verify writer
- Null verified_by reject stamps `verified_at` for Alone-OK with tip #1831
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `66451772` onto tip **#1831** was clean.

- Tip has no `ingredient_substitutions` INSERT fixtures in
  `tenant_isolation` (table listed for isolation only)
- Tip already has companion `ingredient_substitutions` verified_at BEFORE
  INSERT tip (`20261210760000`); this tip is a second BEFORE INSERT trigger
  on the same table and remains orthogonal (different column / exception)
- Verification UPDATEs left alone (INSERT-only tip)
- Account-deletion anonymization UPDATEs left alone
- Orthogonal to tip stacks through #1831 (ingredient-substitution verified_at,
  purchase-order submitted_at, setup-attachment created_by, autonomy-rule
  updated_by / created_by, supplier-order sent_by / sent_at, supplier
  delivery verified_by, mise_actions / activity / sales_imports /
  count-session / outreach / recipe evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **27**; pgTAP plan **9**
- focused suite — **4/4** passed
- `npm test` — **1312** total / **1305** pass / **0** fail / **7** cancelled (inherited recalculationCycles)
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1635 / #1309** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
