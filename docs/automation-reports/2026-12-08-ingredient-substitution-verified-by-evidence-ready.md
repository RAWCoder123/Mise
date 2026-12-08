# Ready cut: ingredient substitution verified_by INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-ingredient-substitution-verified-by-evidence-ready`  
Ready re-cut of draft **#1309**

## Gap

`ingredient_substitutions.verified_by` stays nullable so draft / rejected /
expired inserts legitimately leave it null until a later verification UPDATE
stamps the actor. Account-deletion anonymization clears only `verified_by`
(`ON DELETE SET NULL`) and preserves operational history. Direct inserts can
still mint a verified claim with `verified_by` null — a verification that
Activity / audit analysis cannot pin to an operator.

## Change

- Domain helper `validateIngredientSubstitutionVerifiedByEvidence`
  (`missing_verified_by`)
- Additive migration
  `20261208150000_ingredient_substitution_verified_by_evidence.sql`
  (forward-dated past `20261208140000` supplier-item verified_at tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-actor CHECK (stays INSERT-only; account-deletion UPDATE
  escape preserved)
- Does not rewrite any verify writer
- Does not require an actor when status is still draft/rejected/expired
- pgTAP plan=9 from assertion call sites
- Null verified reject stamps `verified_at` so a contested merge with
  companion verified_at tip (#1312) still isolates the missing-verified_by
  failure (same exception message as pairing tip #1531)

## Alone-OK

Ready re-cut of draft **#1309** onto `origin/main` @ `78da7376`. Companion to
verified_at tip #1312 (still draft until its ready cut). Orthogonal to
ingredient-substitution time↔actor pairing tips #1530/#1531, supplier-item
verified tips #1633/#1634, recipe-version verified tips #1631/#1632, and
inventory / restaurant-memory / purchase-line actor tips. Soft-sequential
preferred if another `ingredient_substitutions` BEFORE INSERT tip merges first.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 687 pass / 0 fail / 0 cancelled
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1309**.

Deploy the additive migration before hosted use.
