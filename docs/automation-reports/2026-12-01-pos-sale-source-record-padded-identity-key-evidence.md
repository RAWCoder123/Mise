# POS sale source_record_id padded identity key evidence

Date: 2026-12-01  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-pos-sale-source-record-padded-identity-key-evidence-main`

## Gap

`public.pos_sales.source_record_id` is nullable and bounded only by
`length(trim(...)) between 1 and 200` on current main. That CHECK rejects blank
and whitespace-only values, but it does not require trim-equality. The partial
unique index on `(restaurant_id, source_pos, source_record_id)` where
`source_record_id is not null` can therefore invent a padded twin beside an
unpadded row. Hosted Square sync inserts `left(sale->>'source_record_id', 200)`
without trim; the Edge normalizer mints unpadded `square_<order>_<uid>` keys, so
the hosted path stores clean ids in practice. Setup RPCs btrim before insert.
Trusted direct inserts can still stamp leading/trailing spaces. Idempotent
replay, depletion joins, and planning that key sales by exact
`source_record_id` can then miss the forged twin or collide on conflict. Null
remains valid.

## Change

- Domain: `invalid_source_record_id_shape` via
  `validatePosSaleSourceRecordIdEvidence` / `assertPosSaleSourceRecordId`
- Additive BEFORE INSERT trigger
  `private.enforce_pos_sale_source_record_padded_identity_key_evidence`
  requiring non-null `source_record_id = btrim(...)`
- NOT VALID CHECK mirrors the same rule without rewriting history
- pgTAP plan=9 from assertion call sites (padded / tab-padded rejects, trimmed
  accept + stored value, null accept, padded twin rejected by shape, only
  trimmed identity remains, whitespace-only rejected by tip before length CHECK)

## Alone-OK

Orthogonal to POS sale provider_* padded identity tip #1397 and inventory
through modifier recipe adjustment padded identity tips #1382–#1396. Soft
additive with source_record_id ASCII-C pin #472. Does not rewrite Square OAuth
completion, `service_apply_square_sync_result`, or setup sale import RPCs. Soft
contested merge: none expected with length(trim) CHECK or provider_* tips on
the same table (separate trigger/function/constraint names).

## Verification

- `npm run typecheck` — passed
- focused padded identity key suite — 4/4 passed
- `npm test` — 687 / 680 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable; plan=9 committed from
  assertion call sites
