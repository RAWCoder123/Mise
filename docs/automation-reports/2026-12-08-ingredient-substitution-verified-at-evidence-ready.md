# Ready cut: ingredient substitution verified_at INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-ingredient-substitution-verified-at-evidence-ready`  
Ready re-cut of draft **#1312**

## Gap

`ingredient_substitutions.verified_at` stays nullable so draft / rejected /
expired inserts legitimately leave it null until a later verification UPDATE
stamps the timestamp. Account-deletion anonymization clears only `verified_by`
(`ON DELETE SET NULL`) and preserves `verified_at`. Direct inserts can still
mint a verified claim with `verified_at` null — a verification that Activity /
audit analysis cannot place in time.

## Change

- Domain helper `validateIngredientSubstitutionVerifiedAtEvidence`
  (`missing_verified_at`)
- Additive migration
  `20261208160000_ingredient_substitution_verified_at_evidence.sql`
  (forward-dated past `20261208150000` ingredient-substitution verified_by tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK (stays INSERT-only; orthogonal to companion
  verified_by actor tip)
- Does not rewrite any verify writer
- Does not require a timestamp when status is still draft/rejected/expired
- pgTAP plan=9 from assertion call sites
- Null verified reject stamps `verified_by` so a contested merge with
  companion verified_by tip (#1635) still isolates the missing-verified_at
  failure

## Alone-OK

Ready re-cut of draft **#1312** onto `origin/main` @ `78da7376`. Companion to
verified_by tip #1309 / ready #1635. Orthogonal to ingredient-substitution
time↔actor pairing tips #1530/#1531, supplier-item verified tips #1633/#1634,
recipe-version verified tips #1631/#1632, and inventory / restaurant-memory /
purchase-line actor tips. Soft-sequential preferred if another
`ingredient_substitutions` BEFORE INSERT tip merges first (including #1635).

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 680 pass / 0 fail / 7 cancelled (inherited withTimeout parent cancellations)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1312**.

Deploy the additive migration before hosted use.
