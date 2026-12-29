# Mise action rollback_reference padded identity key evidence

Date: 2026-12-01  
Baseline: `origin/main` @ `78da7376`  
PR tip: Fail closed blank or padded mise action rollback_reference identity keys

## Gap

`public.mise_actions.rollback_reference` is nullable text with no shape CHECK on
current main. Leading / trailing whitespace and whitespace-only values are
accepted. Domain `markReversed` stamps `rollbackReference.trim()` so the happy
path stores a trimmed rollback identity. Trusted direct inserts/updates,
fixtures, and future writers can still stamp padding and invent a durable
rollback identity that no longer exact-equals the reversal evidence /
correlational rollback reference used for audit replay.

## Fix

- Domain: `invalid_rollback_reference_shape` via
  `validateMiseActionRollbackReferenceEvidence` /
  `assertMiseActionRollbackReference`
- Additive BEFORE INSERT OR UPDATE tip + NOT VALID CHECK requiring
  `rollback_reference is null or rollback_reference = btrim(rollback_reference)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite `decide_mise_action` or
  `service_record_mise_action_failure`

## Alone-OK

Orthogonal to #1382–#1410 (including mise_actions.idempotency_key #1387 and
mise_actions.trigger_reference #1410). Soft additive with rollback_reference
cntrl locale pin #578 and rollback evidence #1306.

## Verification

- `npm run typecheck`
- focused suite 4/4
- `npm test`
- `npm run security:static` + `security:backend` + `design:static`
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
