# POS catalog mapping verified actor⇒time evidence

Date: 2026-11-30  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-pos-catalog-mapping-verified-actor-time-evidence-main`

## Gap

Soft status tips require `verified_by` / `verified_at` only when
`pos_catalog_item_mappings.verification_status` is already `verified`. Direct
INSERT can still mint `verified_by` without `verified_at` on `draft` (or any)
rows. Hosted `review_pos_catalog_mapping` stamps actor and time together via
UPDATE. Dual of status⇒actor / status⇒time tips (#1361 / #1362); mirrors
restaurant-memory actor⇒time tip (#1369).

## Change

- Domain `validatePosCatalogMappingVerifiedActorTimeEvidence` → `missing_verified_at`
- Additive BEFORE INSERT tip only (intentionally no actor-implies-time CHECK)
- Exception reuses #1362: `POS catalog mapping verification time is required`
- pgTAP plan = 10 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1373, including #1361 / #1362. Soft contested
merge: those verified fixtures already stamp matching times. Null-actor inserts
and account-deletion anonymization UPDATEs remain allowed.

## Verification

- `npm run typecheck`
- focused actor-time suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test` in this environment
