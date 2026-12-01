# POS location padded identity key evidence

Date: 2026-12-01  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-pos-location-padded-identity-key-evidence-main`

## Gap

`public.pos_locations.external_location_id` is NOT NULL and participates in the
unique index `(restaurant_id, pos_integration_id, external_location_id)` on
current main, but no trim-equality CHECK exists. Hosted Square sync inserts
`left(location_row->>'external_location_id', 128)` without trimming; provider
IDs are expected already unpadded, so the hosted path stores clean keys in
practice. Trusted direct inserts can still stamp leading/trailing whitespace
and invent a parallel unique identity beside the unpadded hosted row. Catalog
mapping joins and sale resolution that assume one provider location identity
can then miss the forged twin or collide on replay.

## Change

- Domain: `invalid_external_location_id_shape` via
  `validatePosLocationExternalLocationIdEvidence` /
  `assertPosLocationExternalLocationId`
- Additive BEFORE INSERT trigger
  `private.enforce_pos_location_padded_identity_key_evidence` requiring
  `external_location_id = btrim(...)`
- NOT VALID CHECK mirrors the same rule without rewriting history
- pgTAP plan=8 from assertion call sites (padded / tab-padded direct rejects,
  trimmed accept + stored values, padded twin rejected by shape, only trimmed
  identity remains)

## Alone-OK

Orthogonal to inventory through purchase-decision padded identity tips
#1382–#1393, POS catalog verified_at/by soft-null tips #1361/#1362/#1374/#1375,
and Square location authorize/pause #1113. Does not rewrite Square OAuth
completion or catalog sync writers. Soft contested merge: none expected with
length-only or verifier soft-null tips on adjacent POS tables.

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 7/7 passed
- `npm test` — 690 / 683 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable; plan=8 committed from
  assertion call sites
