# Recipe version verified_at INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Draft source: **#1311**

## Gap

`recipe_versions.verified_at` is nullable so draft / retired inserts
legitimately leave it null until a later verification UPDATE stamps the
timestamp. Account-deletion anonymization clears only `verified_by`
(`ON DELETE SET NULL`) and preserves `verified_at`. Direct inserts can still
mint `status = 'verified'` with `verified_at = null`, so Activity / audit
analysis cannot place the verification in time.

## Change

- Domain helper `validateRecipeVersionVerifiedAtEvidence` (`missing_verified_at`)
- Additive BEFORE INSERT tip
  `private.enforce_recipe_version_verified_at_evidence`
- Intentionally **no** NOT NULL / status-implies-timestamp CHECK
- Does not rewrite any verify writer (none on current main)
- pgTAP plan=9 from assertion call sites

## Alone-OK

Companion to verified_by tip (#1310 / ready #1631). Orthogonal to
time↔actor pairing tips (#1534/#1535), supplier-item verified tips
(#1313/#1314), and restaurant-memory / inventory actor tips. Soft-sequential
preferred if another `recipe_versions` BEFORE INSERT tip merges first.
