# Recipe version verified time⇒actor evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-recipe-version-verified-time-actor-evidence-main`

## Gap

Soft status tips require `verified_by` / `verified_at` only when
`recipe_versions.status` is already `verified`. Direct INSERT can still mint
`verified_at` without `verified_by` on `draft` / `retired` (or any) rows. No
hosted recipe-version verify writer exists on current main; verification remains
a direct UPDATE that stamps actor and time together. Dual of status⇒actor /
status⇒time tips (#1310 / #1311); companion dual of actor⇒time tip (#1376);
mirrors POS catalog time⇒actor tip (#1375).

## Change

- Domain `validateRecipeVersionVerifiedTimeActorEvidence` → `missing_verified_by`
- Additive BEFORE INSERT tip only (intentionally no time-implies-actor CHECK)
- Exception reuses #1310: `Recipe version verifier is required`
- pgTAP plan = 10 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1376, including #1310 / #1311 / #1376. Soft
contested merge: those verified fixtures already stamp matching pairs. When
#1376 also lands, its "time without actor remains allowed" pgTAP assertion
needs updating. Null-time inserts and account-deletion anonymization UPDATEs
remain allowed.

## Verification

- [x] `npm run typecheck`
- [x] focused time-actor suite 4/4
- [x] `npm test` (687 total / 680 pass / 0 fail / 7 cancelled)
- [x] `npm run security:static`
- [x] `npm run security:backend`
- [x] `npm run design:static`
- Docker unavailable for `npm run supabase:test` in this environment
