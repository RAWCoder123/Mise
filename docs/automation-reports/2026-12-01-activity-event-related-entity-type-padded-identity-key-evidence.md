# Activity event related_entity_type padded identity key evidence

Date: 2026-12-04  
Baseline: `origin/main` @ `78da7376`  
Ready re-cut of draft **#1416** (`0a3c3e32`)  
PR tip: Fail closed blank or padded activity event related_entity_type identity keys

## Gap

`public.activity_events.related_entity_type` is nullable text with no shape
CHECK on current main. Leading / trailing whitespace and whitespace-only
values are accepted. Hosted `private.append_activity_event` (via
`public.service_append_activity_event`) stamps
`nullif(left(trim(p_related_entity_type), 80), '')` so the happy path stores a
trimmed related-entity type label. Trusted direct inserts, fixtures, and
future writers can still stamp padding and invent a durable related-entity
type label that no longer exact-equals sibling
`operational_issues.related_entity_type` / `ActivityRelatedEntityType`
vocabulary used for audit replay and filtering.

## Fix

- Domain: `invalid_related_entity_type_shape` via
  `validateActivityEventRelatedEntityTypeEvidence` /
  `assertActivityEventRelatedEntityType`
- Additive BEFORE INSERT tip + NOT VALID CHECK requiring
  `related_entity_type is null or related_entity_type = btrim(related_entity_type)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite `append_activity_event` or
  `service_append_activity_event`

## Alone-OK

Orthogonal to #1382–#1415 (including activity_events.idempotency_key #1386,
activity_events.trigger_reference #1412, activity_events.related_entity_id
#1414, and activity_events.sequence_id #1415). Soft additive with
related_entity_type cntrl locale pin #572 and ASCII-C pin #1200.

## Verification

- `npm run typecheck`
- focused suite 4/4
- `npm test`
- `npm run security:static` + `security:backend` + `design:static`
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
