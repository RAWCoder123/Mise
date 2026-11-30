# Recipe version verified actor⇒time evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-recipe-version-verified-actor-time-evidence-main`

## Gap

Soft status tips require `verified_by` / `verified_at` only when
`recipe_versions.status` is already `verified`. Direct INSERT can still mint
`verified_by` without `verified_at` on `draft` / `retired` (or any) rows. No
hosted recipe-version verify writer exists on current main; verification remains
a direct UPDATE that stamps actor and time together. Dual of status⇒actor /
status⇒time tips (#1310 / #1311); mirrors POS catalog actor⇒time tip (#1374).

## Change

- Domain `validateRecipeVersionVerifiedActorTimeEvidence` → `missing_verified_at`
- Additive BEFORE INSERT tip only (intentionally no actor-implies-time CHECK)
- Exception reuses #1311: `Recipe version verification time is required`
- pgTAP plan = 10 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1375, including #1310 / #1311. Soft contested
merge: those verified fixtures already stamp matching times. Null-actor inserts
and account-deletion anonymization UPDATEs remain allowed. Companion
time⇒actor dual remains separate.

## Verification

- [x] `npm run typecheck`
- [x] focused actor-time suite 4/4
- [x] `npm test` (687 total / 680 pass / 0 fail / 7 cancelled)
- [x] `npm run security:static`
- [x] `npm run security:backend`
- [x] `npm run design:static`
- Docker unavailable for `npm run supabase:test` in this environment
