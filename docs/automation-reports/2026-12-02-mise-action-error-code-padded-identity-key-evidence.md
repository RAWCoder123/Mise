# Mise action error_code padded identity key evidence

Date: 2026-12-02  
Baseline: `origin/main` @ `78da7376`  
PR tip: Fail closed blank or padded mise action error_code identity keys

## Gap

`public.mise_actions.error_code` is nullable text with no shape CHECK on
current main. Leading / trailing whitespace and whitespace-only values are
accepted. Hosted `private.service_record_mise_action_failure` already rejects
codes that do not match `^[a-z0-9_]{1,80}$`, so the happy failure path cannot
stamp padding. Trusted direct inserts/updates, fixtures, and future writers can
still stamp padding and invent a durable failure label that no longer
exact-equals sibling failure labels used for audit replay, filtering, and
operator-facing failure classification.

## Fix

- Domain: `invalid_error_code_shape` via
  `validateMiseActionErrorCodeEvidence` /
  `assertMiseActionErrorCode`
- Additive BEFORE INSERT OR UPDATE tip + NOT VALID CHECK requiring
  `error_code is null or error_code = btrim(error_code)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite `decide_mise_action` or
  `service_record_mise_action_failure`

## Alone-OK

Orthogonal to #1382–#1417 (including mise_actions.idempotency_key #1387,
mise_actions.trigger_reference #1410, mise_actions.rollback_reference #1411,
and activity_events.error_code #1417). Soft additive with mise_actions.error_code
COLLATE C pins #441 / #449 and failure evidence #1305.

## Verification

- `npm run typecheck`
- focused suite 4/4
- `npm test`
- `npm run security:static` + `security:backend` + `design:static`
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
