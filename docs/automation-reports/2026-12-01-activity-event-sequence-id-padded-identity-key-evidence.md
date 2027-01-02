# Activity event sequence_id padded identity key evidence

Date: 2026-12-04  
Baseline: `origin/main` @ `78da7376`  
Ready re-cut of draft **#1415** (`e34a5320`)  
PR tip: Fail closed blank or padded activity event sequence_id identity keys

## Gap

`public.activity_events.sequence_id` is nullable text with no shape CHECK on
current main. Leading / trailing whitespace and whitespace-only values are
accepted. Hosted `private.append_activity_event` (via
`public.service_append_activity_event`) stamps
`nullif(left(trim(p_sequence_id), 240), '')` so the happy path stores a
trimmed operational-story sequence identity. Trusted direct inserts, fixtures,
and future writers can still stamp padding and invent a durable sequence
identity that no longer exact-equals sibling activity rows grouped by
`(restaurant_id, sequence_id)` for Activity History replay.

## Fix

- Domain: `invalid_sequence_id_shape` via
  `validateActivityEventSequenceIdEvidence` /
  `assertActivityEventSequenceId`
- Additive BEFORE INSERT tip + NOT VALID CHECK requiring
  `sequence_id is null or sequence_id = btrim(sequence_id)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite `append_activity_event` or
  `service_append_activity_event`

## Alone-OK

Orthogonal to #1382–#1414 (including activity_events.idempotency_key #1386,
activity_events.trigger_reference #1412, and activity_events.related_entity_id
#1414). Soft additive with sequence_id cntrl locale pin #574.

## Verification

- `npm run typecheck`
- focused suite 4/4
- `npm test`
- `npm run security:static` + `security:backend` + `design:static`
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
