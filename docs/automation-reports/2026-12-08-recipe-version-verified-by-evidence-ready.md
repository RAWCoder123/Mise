# Ready cut: recipe version verified_by INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-recipe-version-verified-by-evidence-ready`  
Ready re-cut of draft **#1310**

## Gap

`recipe_versions.verified_by` stays nullable so account-deletion anonymization
can clear only the deleted operator's auth identity while preserving the recipe
version's operational history (`ON DELETE SET NULL`). Writers may INSERT draft
recipe versions and only later UPDATE into `status = 'verified'` with a stamped
actor. Direct inserts can still mint a verified claim with `verified_by` null —
an unattributable verification that Activity / audit analysis cannot pin to an
operator.

## Change

- Domain helper `validateRecipeVersionVerifiedByEvidence`
  (`missing_verified_by`)
- Additive migration
  `20261208110000_recipe_version_verified_by_evidence.sql`
  (forward-dated past `20261208100000` restaurant-memory decision-time tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL / status-implies-actor
  CHECK (would block auth anonymization UPDATEs)
- Does not rewrite any verify writer
- Does not require an actor when status is still draft or retired
- pgTAP plan=9 from assertion call sites

## Alone-OK

Ready re-cut of draft **#1310** onto `origin/main` @ `78da7376`. Companion to
verified_at tip #1311. Orthogonal to recipe-version time↔actor pairing tips
#1534/#1535, supplier-item verified tips #1313/#1314, and inventory /
restaurant-memory / purchase-line actor tips. Soft-sequential preferred if
another `recipe_versions` BEFORE INSERT tip merges first.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 680 pass / 0 fail / 7 cancelled (inherited withTimeout parent cancellations)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1310**.

Deploy the additive migration before hosted use.
