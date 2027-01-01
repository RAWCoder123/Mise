# POS integration external_location_id padded identity key evidence

Date: 2026-12-01  
Baseline: `origin/main` @ `78da7376`  
PR tip: Fail closed blank or padded POS integration external_location_id identity keys

## Gap

`public.pos_integrations.external_location_id` is nullable text with no shape
CHECK on current main. Leading / trailing whitespace and whitespace-only values
are accepted. Hosted Square OAuth complete stamps
`nullif(trim(coalesce(p_external_location_id, '')), '')` so the happy path
stores a trimmed primary location snapshot (or null when disconnected / blank).
Trusted direct service_role inserts/updates, fixtures, and future writers can
still stamp padding and invent a durable primary POS location identity that no
longer exact-equals the provider location id / sibling
`pos_locations.external_location_id` used for catalog mapping and sale
resolution.

## Fix

- Domain: `invalid_external_location_id_shape` via
  `validatePosIntegrationExternalLocationIdEvidence` /
  `assertPosIntegrationExternalLocationId`
- Additive BEFORE INSERT OR UPDATE tip + NOT VALID CHECK requiring
  `external_location_id is null or external_location_id = btrim(external_location_id)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite Square OAuth complete or sync RPCs

## Alone-OK

Orthogonal to #1382–#1408 (including pos_locations.external_location_id #1394
and pos_integrations.sync_cursor #1408). Soft additive with
external_location_id locale pin #466.

## Verification

- `npm run typecheck`
- focused suite 4/4
- `npm test`
- `npm run security:static` + `security:backend` + `design:static`
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
