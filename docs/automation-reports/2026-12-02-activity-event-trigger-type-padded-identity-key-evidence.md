# Activity event trigger_type padded identity key evidence

Date: 2026-12-05  
Branch: `cursor/mise-activity-trigger-type-padded-identity-key-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1423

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

Orthogonal to inventory #1382/#1509, restaurant-task #1383/#1508,
supplier-delivery #1384/#1507, finding-decision #1385/#1505, activity-event
idempotency #1386/#1506, mise-action #1387/#1504, and trigger_reference #1412.
Soft additive with trigger_type cntrl locale pin #568 and ASCII-C pin #1201.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed
  (`activityEventTriggerTypePaddedIdentityKeyEvidence`)
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; plan=11 committed from
  assertion call sites
