# Activity event error_code padded identity key evidence

Date: 2026-12-05  
Branch: `cursor/mise-activity-error-code-padded-identity-key-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1417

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

Orthogonal to inventory #1382/#1509, restaurant-task #1383/#1508,
supplier-delivery #1384/#1507, finding-decision #1385/#1505, activity-event
#1386/#1506, mise-action #1387/#1504, activity trigger_reference #1412/#1481,
activity related_entity/sequence tips #1414–#1416/#1477–#1479, mise action
error_code #1418, finding_id #1422/#1511, and activity trigger_type
#1423/#1510. Soft additive with activity_events.error_code cntrl locale pin
#575.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed
  (`activityEventErrorCodePaddedIdentityKeyEvidence`)
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; plan=11 committed from
  assertion call sites
