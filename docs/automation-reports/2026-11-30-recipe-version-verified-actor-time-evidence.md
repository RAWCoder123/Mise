# Recipe version verified actor⇒time evidence

Date: 2026-12-05  
Branch: `cursor/mise-recipe-version-verified-actor-time-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1376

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

- `npm run typecheck` — passed
- focused actor-time suite — 4/4 passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan committed from assertion call sites
