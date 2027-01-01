# Soft-seq ready cut: recipe_versions verified_at evidence

Date: 2026-12-26  
Stacked on tip **#1834** @ `f4e22bbf`  
Branch: `cursor/mise-recipe-version-verified-at-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1632** (draft **#1311**)

## Gap

`recipe_versions.verified_at` is nullable so draft / retired inserts
legitimately leave it null until a later verification UPDATE stamps the
timestamp. Account-deletion anonymization clears only `verified_by`
(`ON DELETE SET NULL`) and preserves `verified_at`. Direct inserts can still
mint a verified claim with `verified_at` null — a verification that Activity /
audit analysis cannot place in time.

## Change

- Domain helper `validateRecipeVersionVerifiedAtEvidence`
  (`missing_verified_at`)
- Additive migration renamed
  `20261208120000` → `20261210800000_recipe_version_verified_at_evidence.sql`
  past tip supplier-item verified_by evidence `20261210790000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK (preserves draft inserts, verification
  UPDATEs, and account-deletion anonymization; orthogonal to companion
  verified_by actor tip #1631 which is not yet on tip)
- Does not rewrite any verify writer
- Null verified_at reject stamps `verified_by` for Alone-OK with future
  companion verified_by tip
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `d9722d47` onto tip **#1834** was clean.

- Tip `tenant_isolation` mentions `recipe_versions` only in the table
  allowlist (no INSERT fixtures) — soft contested, Alone-OK
- Tip has no competing `recipe_versions` BEFORE INSERT tip — Alone-OK as
  first tip on this table in the soft-seq stack
- Tip `recipe_confirmed_by` evidence (`20261210590000`) targets
  `menu_items`, not `recipe_versions` — orthogonal
- Verification UPDATEs left alone (INSERT-only tip)
- Account-deletion anonymization UPDATEs left alone (`verified_by` cleared,
  `verified_at` preserved)
- Orthogonal to tip stacks through #1834 (supplier-item verified_by /
  verified_at, ingredient-substitution verified_by / verified_at,
  purchase-order submitted_at, setup-attachment created_by, autonomy-rule
  updated_by / created_by, supplier-order sent_by / sent_at, supplier
  delivery verified_by, mise_actions / activity / sales_imports /
  count-session / outreach / recipe confirmation evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **27**; pgTAP plan **9**
- focused suite — **4/4** passed
- `npm test` — **1324** total / **1317** pass / **0** fail / **7** cancelled (inherited recalculationCycles)
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1632 / #1311** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
