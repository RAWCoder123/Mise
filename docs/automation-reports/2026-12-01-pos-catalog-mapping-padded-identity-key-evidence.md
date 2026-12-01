# POS catalog mapping padded identity key evidence

Date: 2026-12-01  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-pos-catalog-mapping-padded-identity-key-evidence-main`

## Gap

`public.pos_catalog_item_mappings.external_catalog_item_id` and
`external_variation_id` are NOT NULL and participate in the unique index
`(restaurant_id, pos_location_id, external_catalog_item_id,
external_variation_id, effective_from)` on current main, but no trim-equality
CHECK exists. Hosted Square catalog sync inserts
`left(..., 128)` without trimming; provider IDs are expected already unpadded,
so the hosted path stores clean keys in practice. Trusted direct inserts can
still stamp leading/trailing whitespace and invent a parallel unique identity
beside the unpadded hosted row. Sale/recipe resolution and mapping review that
assume one provider catalog identity can then miss the forged twin or collide
on replay. Empty `external_variation_id` remains a valid no-variation identity;
whitespace-only variation invents a twin of `''`.

## Change

- Domain: `invalid_external_catalog_item_id_shape` /
  `invalid_external_variation_id_shape` via
  `validatePosCatalogExternalCatalogItemIdEvidence` /
  `validatePosCatalogExternalVariationIdEvidence` /
  `assertPosCatalogExternalCatalogItemId` /
  `assertPosCatalogExternalVariationId`
- Additive BEFORE INSERT trigger
  `private.enforce_pos_catalog_mapping_padded_identity_key_evidence` requiring
  both identity columns equal `btrim(...)`
- NOT VALID CHECKs mirror the same rules without rewriting history
- pgTAP plan=12 from assertion call sites (padded / tab-padded rejects for both
  keys, trimmed accept + stored values, padded twin rejected by shape, empty
  variation accept, whitespace-only variation reject)

## Alone-OK

Orthogonal to inventory through POS location padded identity tips #1382–#1394,
POS catalog verified_at/by soft-null tips #1361/#1362/#1374/#1375, and ASCII-C
POS mapping pins. Does not rewrite Square OAuth completion or catalog sync
writers. Soft contested merge: none expected with length-only or verifier
soft-null tips on adjacent POS tables.

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 9/9 passed
- `npm test` — 692 / 685 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable; plan=12 committed from
  assertion call sites
