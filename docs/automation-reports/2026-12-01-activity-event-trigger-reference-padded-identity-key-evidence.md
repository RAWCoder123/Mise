# Activity event trigger_reference padded identity key evidence

Date: 2026-12-01  
Baseline: `origin/main` @ `78da7376`  
PR tip: Fail closed blank or padded activity event trigger_reference identity keys

## Gap

`public.activity_events.trigger_reference` is nullable text with no shape CHECK on
current main. Leading / trailing whitespace and whitespace-only values are
accepted. Hosted `private.append_activity_event` (via
`public.service_append_activity_event`) stamps
`nullif(left(trim(p_trigger_reference), 240), '')` so the happy path stores a
trimmed correlational trigger identity. Trusted direct inserts, fixtures, and
future writers can still stamp padding and invent a durable trigger identity
that no longer exact-equals sibling `mise_actions.trigger_reference` /
operating-plan correlation used for audit replay.

## Fix

- Domain: `invalid_trigger_reference_shape` via
  `validateActivityEventTriggerReferenceEvidence` /
  `assertActivityEventTriggerReference`
- Additive BEFORE INSERT tip + NOT VALID CHECK requiring
  `trigger_reference is null or trigger_reference = btrim(trigger_reference)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite `append_activity_event` or
  `service_append_activity_event`

## Alone-OK

Orthogonal to #1382–#1411 (including activity_events.idempotency_key #1386 and
mise_actions.trigger_reference #1410). Soft additive with trigger_reference
cntrl locale pin #571 and ASCII-C pin #1197.

## Verification

- `npm run typecheck`
- focused suite 4/4
- `npm test`
- `npm run security:static` + `security:backend` + `design:static`
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
