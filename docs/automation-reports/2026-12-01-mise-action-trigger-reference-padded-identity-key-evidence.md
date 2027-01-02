# Mise action trigger_reference padded identity key evidence

Date: 2026-12-01  
Baseline: `origin/main` @ `78da7376`  
PR tip: Fail closed blank or padded mise action trigger_reference identity keys

## Gap

`public.mise_actions.trigger_reference` is nullable text with no shape CHECK on
current main. Leading / trailing whitespace and whitespace-only values are
accepted. Hosted writers stamp
`nullif(left(trim(p_trigger_reference), 240), '')` so the happy path stores a
trimmed correlational trigger identity (or null when unset / blank). Trusted
direct inserts/updates, fixtures, and future writers can still stamp padding and
invent a durable trigger identity that no longer exact-equals the provider
event / sibling activity `trigger_reference` used for correlation and audit
replay.

## Fix

- Domain: `invalid_trigger_reference_shape` via
  `validateMiseActionTriggerReferenceEvidence` /
  `assertMiseActionTriggerReference`
- Additive BEFORE INSERT OR UPDATE tip + NOT VALID CHECK requiring
  `trigger_reference is null or trigger_reference = btrim(trigger_reference)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite `decide_mise_action` or
  `service_record_mise_action_failure`

## Alone-OK

Orthogonal to #1382–#1409 (including mise_actions.idempotency_key #1387). Soft
additive with trigger_reference cntrl locale pin #576.

## Verification

- `npm run typecheck`
- focused suite 4/4
- `npm test`
- `npm run security:static` + `security:backend` + `design:static`
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
