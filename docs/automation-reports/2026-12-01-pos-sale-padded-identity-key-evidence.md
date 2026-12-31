# POS sale padded identity key evidence

Date: 2026-12-01  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-pos-sale-padded-identity-key-evidence-main`

## Gap

`public.pos_sales.provider_location_id`, `provider_catalog_item_id`, and
`provider_variation_id` are nullable and bounded only by length-without-trim
plus control-character CHECKs on current main. Hosted Square sync inserts
`nullif(left(trim(...), 128), '')`, so the hosted path stores clean keys in
practice. Trusted direct inserts can still stamp leading/trailing spaces and
invent a parallel provider identity beside the unpadded hosted row. Recipe
depletion and planning that resolve sales through exact provider
catalog/variation identity can then miss the forged twin or collide when
replaying the same sale line under a different `source_record_id`. Null remains
valid; whitespace-only values are padded shapes that must fail closed rather
than becoming non-null opaque twins of null. Control-character rejection stays
with the existing length/cntrl CHECKs.

## Change

- Domain: `invalid_provider_location_id_shape` /
  `invalid_provider_catalog_item_id_shape` /
  `invalid_provider_variation_id_shape` via
  `validatePosSaleProviderLocationIdEvidence` /
  `validatePosSaleProviderCatalogItemIdEvidence` /
  `validatePosSaleProviderVariationIdEvidence` /
  `assertPosSaleProviderLocationId` /
  `assertPosSaleProviderCatalogItemId` /
  `assertPosSaleProviderVariationId`
- Additive BEFORE INSERT trigger
  `private.enforce_pos_sale_padded_identity_key_evidence` requiring each
  non-null provider identity column equal `btrim(...)`
- NOT VALID CHECKs mirror the same rules without rewriting history
- pgTAP plan=14 from assertion call sites (padded rejects for all three keys,
  trimmed accept + stored values, padded twin rejected by shape, null accept,
  whitespace-only rejects)

## Alone-OK

Orthogonal to inventory through modifier recipe adjustment padded identity tips
#1382–#1396. Soft additive with POS provider-identity ASCII-C pin (#417). Does
not rewrite Square OAuth completion or `service_apply_square_sync_result`. Soft
contested merge: none expected with length/cntrl-only or soft-null tips on
adjacent POS tables.

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 8/8 passed
- `npm test` — 691 / 684 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable; plan=14 committed from
  assertion call sites
