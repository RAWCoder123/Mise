# Ready cut: recipe version verified_at INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-recipe-version-verified-at-evidence-ready`  
Ready re-cut of draft **#1311**

## Gap

`recipe_versions.verified_at` stays nullable so draft / retired inserts
legitimately leave it null until a later verification UPDATE stamps the
timestamp. Account-deletion anonymization clears only `verified_by`
(`ON DELETE SET NULL`) and preserves `verified_at`. Direct inserts can still
mint a verified claim with `verified_at` null — a verification that Activity /
audit analysis cannot place in time.

## Change

- Domain helper `validateRecipeVersionVerifiedAtEvidence`
  (`missing_verified_at`)
- Additive migration
  `20261208120000_recipe_version_verified_at_evidence.sql`
  (forward-dated past `20261208110000` recipe-version verified_by tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK (stays INSERT-only; orthogonal to companion
  verified_by actor tip)
- Does not rewrite any verify writer
- Does not require a timestamp when status is still draft or retired
- pgTAP plan=9 from assertion call sites

## Alone-OK

Ready re-cut of draft **#1311** onto `origin/main` @ `78da7376`. Companion to
verified_by tip #1310 / ready #1631. Orthogonal to recipe-version time↔actor
pairing tips #1534/#1535, supplier-item verified tips #1313/#1314, and
inventory / restaurant-memory / purchase-line actor tips. Soft-sequential
preferred if another `recipe_versions` BEFORE INSERT tip merges first
(including #1631).

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 680 pass / 0 fail / 7 cancelled (inherited withTimeout parent cancellations)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1311**.

Deploy the additive migration before hosted use.
