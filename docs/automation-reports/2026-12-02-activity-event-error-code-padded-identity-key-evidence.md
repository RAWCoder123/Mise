# Activity event error_code padded identity key evidence

Date: 2026-12-02  
Baseline: `origin/main` @ `78da7376`  
PR tip: Fail closed blank or padded activity event error_code identity keys

## Gap

`public.activity_events.error_code` is nullable text with no shape CHECK on
current main. Leading / trailing whitespace and whitespace-only values are
accepted. Hosted `private.append_activity_event` (via
`public.service_append_activity_event`) stamps
`nullif(left(trim(p_error_code), 80), '')` so the happy path stores a trimmed
failure label. Trusted direct inserts, fixtures, and future writers can still
stamp padding and invent a durable failure label that no longer exact-equals
sibling failure labels used for audit replay, filtering, and operator-facing
failure classification.

## Fix

- Domain: `invalid_error_code_shape` via
  `validateActivityEventErrorCodeEvidence` / `assertActivityEventErrorCode`
- Additive BEFORE INSERT tip + NOT VALID CHECK requiring
  `error_code is null or error_code = btrim(error_code)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite `append_activity_event` or
  `service_append_activity_event`

## Alone-OK

Orthogonal to #1382–#1416 (including activity_events.idempotency_key #1386,
activity_events.trigger_reference #1412, activity_events.related_entity_id
#1414, activity_events.sequence_id #1415, and
activity_events.related_entity_type #1416). Soft additive with
activity_events.error_code cntrl locale pin #575.

## Verification

- `npm run typecheck`
- focused suite 4/4
- `npm test`
- `npm run security:static` + `security:backend` + `design:static`
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
