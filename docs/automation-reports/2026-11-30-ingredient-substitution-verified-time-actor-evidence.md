# Ingredient substitution verified time⇒actor evidence

Date: 2026-12-05  
Branch: `cursor/mise-ingredient-substitution-verified-time-actor-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1381

## Gap

Soft status tips require `verified_by` / `verified_at` only when
`ingredient_substitutions.verification_status` is already `verified`. Direct
INSERT can still mint `verified_at` without `verified_by` on `draft` (or any)
rows. Writers stamp actor and time together via UPDATE. Dual of status⇒actor /
status⇒time tips (#1309 / #1312); companion dual of actor⇒time tip (#1380);
mirrors supplier-item time⇒actor tip (#1379).

## Change

- Domain `validateIngredientSubstitutionVerifiedTimeActorEvidence` → `missing_verified_by`
- Additive BEFORE INSERT tip only (intentionally no time-implies-actor CHECK)
- Exception reuses #1309: `Ingredient substitution verifier is required`
- pgTAP plan = 10 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1380, including #1309 / #1312 / #1380. Soft
contested merge: those verified fixtures already stamp matching pairs. When
#1380 also lands, its "time without actor remains allowed" pgTAP assertion
needs updating. Null-time inserts and account-deletion anonymization UPDATEs
remain allowed.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan committed from assertion call sites

