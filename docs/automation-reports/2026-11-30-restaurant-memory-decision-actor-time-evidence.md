# Restaurant memory decision actor⇒time evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-restaurant-memory-decision-actor-time-evidence-main`

## Gap

Soft status tips require `corrected_by` / `corrected_at` only when
`restaurant_memories.status` is already a manager decision. Direct INSERT can
still mint `corrected_by` without `corrected_at` on `active` (or any) rows.
Hosted `update_restaurant_memory` stamps actor and time together via UPDATE.
Dual of status⇒actor / status⇒time tips (#1299 / #1308); mirrors count-session
actor⇒time tip (#1368).

## Change

- Domain `validateRestaurantMemoryDecisionActorTimeEvidence` → `missing_corrected_at`
- Additive BEFORE INSERT tip only (no actor-implies-time CHECK)
- Exception: `Restaurant memory correction time is required`
- pgTAP plan = 10 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1368, including #1299 / #1308. Soft contested
merge: those decision fixtures already stamp matching times. Null-actor inserts
and account-deletion anonymization UPDATEs remain allowed.

## Verification

- `npm run typecheck`
- focused actor-time suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test` in this environment
