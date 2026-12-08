# Recipe version verified_by INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Draft source: **#1310**

## Gap

`recipe_versions.verified_by` stays nullable so account-deletion anonymization
can clear only the deleted operator identity (`ON DELETE SET NULL`) while
preserving verification history. Draft / retired inserts also leave the actor
null until a later verification UPDATE. Direct inserts can still mint
`status = 'verified'` with `verified_by` null, so Activity / audit analysis
cannot pin the verification to an operator.

## Change

- Domain helper `validateRecipeVersionVerifiedByEvidence` (`missing_verified_by`)
- Additive BEFORE INSERT tip
  `private.enforce_recipe_version_verified_by_evidence`
- Intentionally **no** NOT NULL / status-implies-actor CHECK
- Does not rewrite any verify writer (none on current main)
- pgTAP plan=9 from assertion call sites

## Alone-OK

Orthogonal to companion verified_at tip (#1311), time↔actor pairing tips
(#1534/#1535 / drafts #1376/#1377), and supplier-item / count-session /
restaurant-memory actor tips. Soft-sequential preferred if another
`recipe_versions` BEFORE INSERT tip merges first.
