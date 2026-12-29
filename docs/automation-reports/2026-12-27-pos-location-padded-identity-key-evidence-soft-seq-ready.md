# Soft-seq ready cut: POS location padded identity key evidence

Date: 2026-12-27 22:00Z  
Alone-OK / main tip superseded: **#1496** (ready re-cut of draft **#1394**)  
Soft-seq ready PR branch: `cursor/mise-pos-location-padded-soft-seq-ready`  
Stacked on tip **#1869** @ `0ad7759d` (`cursor/mise-purchase-line-unit-pack-unpadded-soft-seq-ready`)  
Feature commit: cherry-pick of `0b8f4a14` → `2ef8f4d4` + rename `d787f395`

## Gap

`public.pos_locations.external_location_id` is NOT NULL with a unique index on
`(restaurant_id, pos_integration_id, external_location_id)` and no
trim-equality CHECK on current main. Hosted Square sync inserts
`left(location_row->>'external_location_id', 128)` without trimming; provider
IDs are expected to arrive already unpadded, so the hosted path stores clean
keys in practice.

Every other insert path (trusted direct service_role inserts, future writers,
fixtures) can still stamp leading or trailing whitespace onto that identity
column. Padded non-empty values invent a parallel unique identity beside the
unpadded hosted row, so catalog mapping joins and sale resolution that assume
one provider location identity can miss the forged twin or collide on replay.

## Soft-seq recon

- Cherry-pick of `0b8f4a14` onto tip **#1869** was clean (new domain module,
  migration, pgTAP, dedicated suite, automation report only).
- Migration `20261201020000` →
  `20261211160000_pos_location_padded_identity_key_evidence.sql`
  past tip purchase-line unit/pack unpadded `20261211150000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip has no prior `pos_locations` padded-identity CHECK or trigger; no tip
  fixture stamps required.

## Alone-OK

Orthogonal to tip stack through #1869 (purchase-line unit/pack / normalized_item_key /
supplier item unique-key / supplier_sku / mise action trigger_type / supplier
confirmation / inventory actor_user_id / transfer-reason / other-reason note /
padded inventory identity / blank source_reference / source allowlists /
purchase-line consistency_flags / recorded_by / supersede-target / credit-memo /
credit-link / prediction facts). Soft additive with POS catalog verified_* tips
already on tip. Leave alone stockout reason #1541 (needs UI #366), receive
#670/#1108–#1109, and approval pairing #1365/#1366. Do not also merge #1496/#1394
when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `posLocationPaddedIdentityKeyEvidence` suite — 7/7 passed
- related POS / padded-identity suites — 77/77 passed
- `npm test` — 1522 total / 1515 pass / 0 fail / 7 cancelled (inherited withTimeout / recalculationCycles #1183)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **25**
- pgTAP plan=8 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1869** → this soft-seq PR (close #1496/#1394 when this lands; do not also
merge #1496; this already includes #1869…#1690).
