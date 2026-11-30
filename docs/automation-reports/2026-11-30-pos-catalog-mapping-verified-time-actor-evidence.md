# POS catalog mapping verified time⇒actor evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-pos-catalog-mapping-verified-time-actor-evidence-main`

## Gap

Soft status tips require `verified_by` / `verified_at` only when
`pos_catalog_item_mappings.verification_status` is already `verified`. Direct
INSERT can still mint `verified_at` without `verified_by` on `draft` (or any)
rows. Hosted `review_pos_catalog_mapping` stamps actor and time together via
UPDATE. Dual of status⇒actor / status⇒time tips (#1361 / #1362); companion dual
of actor⇒time tip (#1374); mirrors restaurant-memory time⇒actor tip (#1373).

## Change

- Domain `validatePosCatalogMappingVerifiedTimeActorEvidence` → `missing_verified_by`
- Additive BEFORE INSERT tip only (intentionally no time-implies-actor CHECK)
- Exception reuses #1361: `POS catalog mapping verifier is required`
- pgTAP plan = 10 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1374, including #1361 / #1362 / #1374. Soft
contested merge: those verified fixtures already stamp matching pairs. When
#1374 also lands, its "time without actor remains allowed" pgTAP assertion
needs updating. Null-time inserts and account-deletion anonymization UPDATEs
remain allowed.

## Verification

- `npm run typecheck`
- focused time-actor suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test` in this environment
