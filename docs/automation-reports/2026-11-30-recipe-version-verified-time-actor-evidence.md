# Recipe version verified time⇒actor evidence

Date: 2026-12-05  
Branch: `cursor/mise-recipe-version-verified-time-actor-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1377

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

- `npm run typecheck` — passed
- focused time-actor suite — 4/4 passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan committed from assertion call sites
