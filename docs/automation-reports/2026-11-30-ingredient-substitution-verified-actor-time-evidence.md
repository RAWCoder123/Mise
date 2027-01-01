# Ingredient substitution verified actor⇒time evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`

## Gap

Soft status tips (#1309 / #1312) require `verified_by` / `verified_at` only when
`verification_status = 'verified'`. Direct INSERT can still mint `verified_by`
with a null `verified_at` on draft / rejected / expired (or any) rows. Writers
stamp actor and time together via UPDATE. Account-deletion anonymization clears
`verified_by` while preserving `verified_at`.

## Change

- Domain: `validateIngredientSubstitutionVerifiedActorTimeEvidence` →
  `missing_verified_at`
- Additive BEFORE INSERT tip only (intentionally no actor-implies-time CHECK)
- Exception reuses #1312: `Ingredient substitution verification time is required`
- pgTAP plan = 10 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1379, including status tips #1309/#1312. Soft
contested merge: those verified fixtures already stamp matching times.
Null-actor inserts and anonymization UPDATEs remain allowed. Companion
time⇒actor dual for ingredient_substitutions remains a separate invent
candidate.

## Verification

- `npm run typecheck`
- focused actor-time suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker `npm run supabase:test` when available
