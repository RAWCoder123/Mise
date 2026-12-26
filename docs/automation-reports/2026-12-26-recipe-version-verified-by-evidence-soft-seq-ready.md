# Soft-seq ready cut: recipe_versions verified_by evidence

Date: 2026-12-26  
Stacked on tip **#1835** @ `a8abd483`  
Branch: `cursor/mise-recipe-version-verified-by-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1631** (draft **#1310**)

## Gap

`recipe_versions.verified_by` is nullable so account-deletion anonymization
can clear only the deleted operator's auth identity while preserving the
recipe version's operational history (`ON DELETE SET NULL`). Draft / retired
rows legitimately leave `verified_by` null. Direct inserts can still mint a
verified claim with `verified_by` null — a verification that Activity /
audit analysis cannot attribute to an operator.

## Change

- Domain helper `validateRecipeVersionVerifiedByEvidence`
  (`missing_verified_by`)
- Additive migration renamed
  `20261208110000` → `20261210810000_recipe_version_verified_by_evidence.sql`
  past tip recipe-version verified_at evidence `20261210800000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-actor CHECK (preserves draft inserts, verification UPDATEs,
  and account-deletion anonymization; orthogonal to companion verified_at
  tip already on tip as #1835)
- Does not rewrite any verify writer
- Null verified_by reject stamps `verified_at` for Alone-OK with tip #1835
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `5854bff7` onto tip **#1835** was clean.

- Tip `tenant_isolation` mentions `recipe_versions` only in the table
  allowlist (no INSERT fixtures) — soft contested, Alone-OK
- Tip already has companion `recipe_versions` BEFORE INSERT tip
  (verified_at #1835 / `20261210800000`) — Alone-OK as orthogonal second
  trigger on this table
- Tip `recipe_confirmed_by` evidence targets `menu_items`, not
  `recipe_versions` — orthogonal
- Verification UPDATEs left alone (INSERT-only tip)
- Account-deletion anonymization UPDATEs left alone (`verified_by` cleared;
  companion tip preserves `verified_at`)
- Orthogonal to tip stacks through #1835 (recipe-version verified_at,
  supplier-item verified_by / verified_at, ingredient-substitution
  verified_by / verified_at, purchase-order submitted_at, setup-attachment
  created_by, autonomy-rule updated_by / created_by, supplier-order
  sent_by / sent_at, supplier delivery verified_by, mise_actions /
  activity / sales_imports / count-session / outreach / recipe confirmation
  evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **26**; pgTAP plan **9**
- focused suite — **4/4** passed
- `npm test` — **1328** total / **1321** pass / **0** fail / **7** cancelled (inherited recalculationCycles)
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1631 / #1310** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.

## Suggested merge order

… → **#1835** → **this PR** (close #1631/#1310 when this merges; #1835
already includes #1834…#1690).
