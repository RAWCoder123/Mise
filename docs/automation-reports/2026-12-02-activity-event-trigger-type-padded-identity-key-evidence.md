# Activity event trigger_type padded identity key evidence

Date: 2026-12-02  
Baseline: `origin/main` @ `78da7376`  
PR tip: Fail closed blank or padded activity event trigger_type identity keys

## Gap

`public.activity_events.trigger_type` is NOT NULL text bounded only by
`length(trim(...)) between 1 and 120` on current main. Leading / trailing
whitespace around an otherwise valid trigger type is accepted. Hosted
`private.append_activity_event` (via `public.service_append_activity_event`)
stamps `left(trim(p_trigger_type), 120)` so the happy path stores a trimmed
correlational trigger class. Trusted direct inserts, fixtures, and future
writers can still stamp padding and invent a durable trigger identity that no
longer exact-equals sibling `mise_actions.trigger_type` / operating-plan
correlation used for audit replay and filtering.

## Fix

- Domain: `invalid_identity_key_shape` via
  `validateActivityEventTriggerTypeEvidence` / `assertActivityEventTriggerType`
- Additive BEFORE INSERT tip + NOT VALID CHECK requiring
  `trigger_type = btrim(trigger_type)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite `append_activity_event` or
  `service_append_activity_event`
- Does not cover `idempotency_key` / `trigger_reference` (owned by #1386 /
  #1412)

## Alone-OK

Orthogonal to #1382–#1422 (including activity_events.idempotency_key #1386 and
trigger_reference #1412). Soft additive with trigger_type cntrl locale pin
#568 and ASCII-C pin #1201.

## Verification

- `npm run typecheck` — passed
- focused suite 4/4 — passed
- `npm test` → 687 tests / 680 pass / 0 fail / 7 cancelled
  (pre-existing `cancelledByParent` timeout suite; unrelated to this tip)
- `npm run security:static` + `security:backend` + `design:static` — passed
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
