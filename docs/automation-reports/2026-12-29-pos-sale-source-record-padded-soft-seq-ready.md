# Soft-seq ready cut: POS sale source_record_id padded identity

Date: 2026-12-29 15:00Z  
Alone-OK / main tip superseded: **#1493** (ready re-cut of **#1398**)  
Soft-seq ready PR branch: `cursor/mise-pos-sale-source-record-padded-soft-seq-ready`  
Stacked on tip **#1910** @ `a0cc555a` (`cursor/mise-supplier-order-provider-message-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `1540b7e8` → `f2dd71f6` + migration rename `81ee962a`

## Gap

`public.pos_sales.source_record_id` is nullable and bounded only by
`length(trim(...)) between 1 and 200` on current main. That CHECK rejects blank
and whitespace-only values, but it does not require trim-equality. The partial
unique index on `(restaurant_id, source_pos, source_record_id)` where
`source_record_id is not null` therefore accepts a padded twin beside an
unpadded row.

Hosted Square sync inserts `left(sale->>'source_record_id', 200)` without trim;
the Edge normalizer mints unpadded `square_<order>_<uid>` keys, so the hosted
path stores clean ids in practice. Setup RPCs btrim before insert. Trusted
direct service_role inserts, fixtures, and future writers can still stamp
leading or trailing spaces and invent a parallel sale-line identity. Idempotent
replay, depletion joins, and planning that key sales by exact
`source_record_id` can then miss the forged twin or collide on conflict.

This tip fails closed at the database boundary for every insert path when a
non-null `source_record_id` retains leading/trailing whitespace. Null remains a
valid unknown-source-record state. Length bounds stay with the existing CHECK;
ASCII-C reattachments stay with their own tips (#472). Square OAuth completion,
`service_apply_square_sync_result`, and setup sale import RPCs are not
rewritten.

## Soft-seq recon

- Cherry-pick of `1540b7e8` onto tip **#1910** applied cleanly (no conflicts).
- Migration `20261201060000` →
  `20261211570000_pos_sale_source_record_padded_identity_key_evidence.sql`
  past tip supplier order provider_message_id padded `20261211560000`.
- Dedicated TS suite migration path updated to the renamed file.
- Soft contested: none. Tip suites INSERT unpadded or null
  `pos_sales.source_record_id` values only (Square sync result, purchase
  approval authority, authoritative POS recipe identity, tenant isolation). No
  tip fixture stamps leading/trailing whitespace on `source_record_id`.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with source_record_id ASCII-C pin #472.

## Alone-OK

Orthogonal to tip stack through #1910 (supplier order provider_message_id
padded / supplier email delivery provider_message_id padded / supplier email
delivery RFC message id padded / Square merchant_id padded / outreach message
provider_message_id padded / outreach message idempotency_key padded /
outreach event provider_event_id padded / outreach event provider_message_id
padded / Gmail provider_subject padded / POS integration sync_cursor padded /
and earlier padded identity stack). Sibling POS sale provider_* (#1494) and POS
catalog mapping (#1495) padded identity tips remain orthogonal.

## Verification (this soft-seq cut)

- Assertion call sites from source (`grep -cE '^select (is|isnt|ok|matches|has_function)\('`
  on the dedicated pgTAP file): **9**; `plan(9)` matches.
- Dedicated: `tests/posSaleSourceRecordPaddedIdentityKeyEvidence.test.ts` **4/4**.
- Related: `tests/posSale*.test.ts` **10/10**.
- `npm test`: **1725** total / **1718** pass / **0** fail / **7** cancelled
  (tip #1910 recorded 1721/1714/0/7; +4 dedicated; 7 cancelled
  recalculationCycles/withTimeout pattern reproduced).
- `npm run typecheck`: passed.
- `npm run security:static`: passed.
- `npm run security:backend`: passed.
- `npm run design:static`: passed.
- `npm run supabase:test`: not run (Docker/pgTAP unavailable in this
  environment); dedicated pgTAP plan=9 remains for hosted proof.

## Suggested merge order

… → **#1910** → this PR (close #1493/#1398 when it merges; do not also merge
#1493; this already includes #1910…#1690).
