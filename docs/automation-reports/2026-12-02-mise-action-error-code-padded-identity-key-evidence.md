# Mise action error_code padded identity key evidence

Date: 2026-12-05  
Branch: `cursor/mise-actions-error-code-padded-identity-key-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1418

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

Orthogonal to inventory #1382/#1509, restaurant-task #1383/#1508,
supplier-delivery #1384/#1507, finding-decision #1385/#1505, activity-event
#1386/#1506, mise-action #1387/#1504, activity error_code #1417, finding_id
#1422/#1511, activity trigger_type #1423/#1510, and supplier email
last_error_code #1419/#1512. Soft additive with mise_actions.error_code
COLLATE C pins #441 / #449 and failure evidence #1305.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed
  (`miseActionErrorCodePaddedIdentityKeyEvidence`)
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; plan=11 committed from
  assertion call sites
