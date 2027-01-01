# Soft-seq ready cut: POS catalog mapping padded identity

Date: 2026-12-29 17:00Z  
Alone-OK / main tip superseded: **#1495** (ready re-cut of **#1395**)  
Soft-seq ready PR branch: `cursor/mise-pos-catalog-mapping-padded-soft-seq-ready`  
Stacked on tip **#1912** @ `45e26198` (`cursor/mise-pos-sale-provider-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `d3024f65` → `9628106a` + migration rename `d37bdc64`

## Gap

`public.pos_catalog_item_mappings.external_catalog_item_id` and
`external_variation_id` sit under a unique index on
`(restaurant_id, pos_location_id, external_catalog_item_id,
external_variation_id, effective_from)` with no trim-equality CHECK on current
main. Hosted Square catalog sync inserts `left(..., 128)` without trim;
provider IDs are expected to arrive already unpadded, so the hosted path stores
clean keys in practice. Trusted direct inserts can still stamp
leading/trailing whitespace and invent a parallel unique identity beside the
unpadded hosted row. Sale/recipe resolution and mapping review that assume one
provider catalog identity can then miss the forged twin or collide on replay.
Empty `external_variation_id` remains a valid no-variation identity;
whitespace-only variation invents a twin of `''` and must fail closed. Blank
catalog item ids remain owned by NOT NULL / application writers. Length bounds
and control-character pins stay with their own tips. Square OAuth completion
and catalog sync writers are not rewritten.

## Soft-seq recon

- Cherry-pick of `d3024f65` onto tip **#1912** applied cleanly (no conflicts).
- Migration `20261201030000` →
  `20261211590000_pos_catalog_mapping_padded_identity_key_evidence.sql`
  past tip POS sale provider padded `20261211580000`.
- Dedicated TS suite migration path updated to the renamed file.
- Soft contested: none. Tip suites INSERT unpadded
  `pos_catalog_item_mappings.external_catalog_item_id` /
  `external_variation_id` values only (authoritative POS recipe identity, POS
  catalog verified_at/by/actor-time soft-null tips, mapping review workflow).
  No tip fixture stamps leading/trailing whitespace on these catalog identity
  columns.
- Function/trigger/constraint names do not collide with tip stack (distinct
  from POS catalog verified_* evidence and POS sale padded guards).
- Soft additive with POS catalog verified_at/by/actor-time tips already on the
  tip stack (#1799/#1800/#1801/#1802 lineage) and ASCII-C POS mapping pins
  where present.

## Alone-OK

Orthogonal to tip stack through #1912 (POS sale provider_* padded / POS sale
source_record_id padded / supplier order provider_message_id padded / supplier
email delivery provider_message_id padded / supplier email delivery RFC message
id padded / Square merchant_id padded / outreach message provider_message_id
padded / outreach message idempotency_key padded / outreach event
provider_event_id padded / outreach event provider_message_id padded / Gmail
provider_subject padded / POS integration sync_cursor padded / and earlier
padded identity stack). Sibling POS location padded tip (#1496 / soft-seq
#1870) remains orthogonal.

## Verification (this soft-seq cut)

- Assertion call sites from source (`grep -cE '^select (is|isnt|ok|matches|has_function)\('`
  on the dedicated pgTAP file): **12**; `plan(12)` matches.
- Dedicated: `tests/posCatalogMappingPaddedIdentityKeyEvidence.test.ts` **9/9**.
- Related: `tests/posCatalog*.test.ts` **27/27**.
- `npm test`: **1742** total / **1742** pass / **0** fail / **0** cancelled
  (tip #1912 recorded 1733/1726/0/7; +9 dedicated; previously cancelled
  recalculationCycles/withTimeout passed here).
- `npm run typecheck`: passed.
- `npm run security:static`: passed.
- `npm run security:backend`: passed.
- `npm run design:static`: passed.
- `npm run supabase:test`: not run (Docker/pgTAP unavailable in this
  environment); dedicated pgTAP plan=12 remains for hosted proof.

## Suggested merge order

… → **#1912** → this PR (close #1495/#1395 when it merges; do not also merge
#1495; this already includes #1912…#1690).
