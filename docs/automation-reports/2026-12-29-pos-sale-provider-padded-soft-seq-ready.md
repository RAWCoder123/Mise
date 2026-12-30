# Soft-seq ready cut: POS sale provider_* padded identity

Date: 2026-12-29 16:00Z  
Alone-OK / main tip superseded: **#1494** (ready re-cut of **#1397**)  
Soft-seq ready PR branch: `cursor/mise-pos-sale-provider-padded-soft-seq-ready`  
Stacked on tip **#1911** @ `ba491ab5` (`cursor/mise-pos-sale-source-record-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `e52c26a0` → `f4c7f52f` + migration rename `b2a372d1`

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
with the existing length/cntrl CHECKs. Square OAuth completion and
`service_apply_square_sync_result` are not rewritten.

## Soft-seq recon

- Cherry-pick of `e52c26a0` onto tip **#1911** applied cleanly (no conflicts).
- Migration `20261201050000` →
  `20261211580000_pos_sale_padded_identity_key_evidence.sql`
  past tip POS sale source_record_id padded `20261211570000`.
- Dedicated TS suite migration path updated to the renamed file.
- Soft contested: none. Tip suites INSERT unpadded or null
  `pos_sales.provider_location_id` / `provider_catalog_item_id` /
  `provider_variation_id` values only (authoritative POS recipe identity,
  purchase approval authority, POS sale source_record_id padded). No tip
  fixture stamps leading/trailing whitespace on these provider columns.
- Function/trigger/constraint names do not collide with tip stack (distinct
  from `enforce_pos_sale_source_record_padded_identity_key_evidence`).
- Soft additive with POS provider-identity ASCII-C pin #417.

## Alone-OK

Orthogonal to tip stack through #1911 (POS sale source_record_id padded /
supplier order provider_message_id padded / supplier email delivery
provider_message_id padded / supplier email delivery RFC message id padded /
Square merchant_id padded / outreach message provider_message_id padded /
outreach message idempotency_key padded / outreach event provider_event_id
padded / outreach event provider_message_id padded / Gmail provider_subject
padded / POS integration sync_cursor padded / and earlier padded identity
stack). Sibling POS catalog mapping (#1495) padded identity tip remains
orthogonal.

## Verification (this soft-seq cut)

- Assertion call sites from source (`grep -cE '^select (is|isnt|ok|matches|has_function)\('`
  on the dedicated pgTAP file): **14**; `plan(14)` matches.
- Dedicated: `tests/posSalePaddedIdentityKeyEvidence.test.ts` **8/8**.
- Related: `tests/posSale*.test.ts` **18/18**.
- `npm test`: **1733** total / **1726** pass / **0** fail / **7** cancelled
  (tip #1911 recorded 1725/1718/0/7; +8 dedicated; 7 cancelled
  recalculationCycles/withTimeout pattern reproduced).
- `npm run typecheck`: passed.
- `npm run security:static`: passed.
- `npm run security:backend`: passed.
- `npm run design:static`: passed.
- `npm run supabase:test`: not run (Docker/pgTAP unavailable in this
  environment); dedicated pgTAP plan=14 remains for hosted proof.

## Suggested merge order

… → **#1911** → this PR (close #1494/#1397 when it merges; do not also merge
#1494; this already includes #1911…#1690).
