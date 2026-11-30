# Restaurant memory decision time⇒actor evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-restaurant-memory-decision-time-actor-evidence-main`

## Gap

Soft status tips require `corrected_by` / `corrected_at` only when
`restaurant_memories.status` is already a manager decision. Direct INSERT can
still mint `corrected_at` without `corrected_by` on `active` (or any) rows.
Hosted `update_restaurant_memory` stamps actor and time together via UPDATE.
Dual of status⇒actor / status⇒time tips (#1299 / #1308); companion dual of
actor⇒time tip (#1369); mirrors count-session time⇒actor tip (#1372).

## Change

- Domain `validateRestaurantMemoryDecisionTimeActorEvidence` → `missing_corrected_by`
- Additive BEFORE INSERT tip only (intentionally no time-implies-actor CHECK)
- Exception reuses #1299: `Restaurant memory decision actor is required`
- pgTAP plan = 10 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1372, including #1299 / #1308 / #1369. Soft
contested merge: those decision fixtures already stamp matching pairs.
Null-time inserts and account-deletion anonymization UPDATEs remain allowed.
When both #1369 and this tip land, #1369's "time without actor remains allowed"
pgTAP assertion needs updating.

## Verification

- `npm run typecheck`
- focused time-actor suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test` in this environment
