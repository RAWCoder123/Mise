# Activity event related_entity_id padded identity key evidence

Date: 2026-12-04  
Baseline: `origin/main` @ `78da7376`  
Ready re-cut of draft **#1414** (`1145121f`)  
PR tip: Fail closed blank or padded activity event related_entity_id identity keys

## Gap

`public.activity_events.related_entity_id` is nullable text with no shape CHECK on
current main. Leading / trailing whitespace and whitespace-only values are
accepted. Hosted `private.append_activity_event` (via
`public.service_append_activity_event`) stamps
`nullif(left(trim(p_related_entity_id), 240), '')` so the happy path stores a
trimmed correlational related-entity identity. Trusted direct inserts, fixtures,
and future writers can still stamp padding and invent a durable related-entity
identity that no longer exact-equals sibling
`operational_issues.related_entity_id` / restaurant_tasks / `mise_actions`
correlation used for audit replay.

## Fix

- Domain: `invalid_related_entity_id_shape` via
  `validateActivityEventRelatedEntityIdEvidence` /
  `assertActivityEventRelatedEntityId`
- Additive BEFORE INSERT tip + NOT VALID CHECK requiring
  `related_entity_id is null or related_entity_id = btrim(related_entity_id)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite `append_activity_event` or
  `service_append_activity_event`

## Alone-OK

Orthogonal to #1382–#1413 (including activity_events.idempotency_key #1386 and
activity_events.trigger_reference #1412). Soft additive with related_entity_id
cntrl locale pin #573 and ASCII-C pin #1198.

## Verification

- `npm run typecheck`
- focused suite 4/4
- `npm test`
- `npm run security:static` + `security:backend` + `design:static`
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
