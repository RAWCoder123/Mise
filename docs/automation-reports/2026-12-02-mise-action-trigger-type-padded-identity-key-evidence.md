# Mise action trigger_type padded identity key evidence

Date: 2026-12-02  
Baseline: `origin/main` @ `78da7376`  
PR tip: Fail closed blank or padded mise action trigger_type identity keys

## Gap

`public.mise_actions.trigger_type` is nullable text with no shape CHECK on
current main. Leading / trailing whitespace and whitespace-only values are
accepted. Hosted writers stamp unpadded correlational trigger classes such as
`supplier_order_drafted`, so the happy path stores a trimmed trigger identity
(or null when unset). Trusted direct inserts/updates, fixtures, and future
writers can still stamp padding and invent a durable trigger identity that no
longer exact-equals sibling `activity_events.trigger_type` / operating-plan
correlation used for audit replay and filtering.

## Fix

- Domain: `invalid_identity_key_shape` via
  `validateMiseActionTriggerTypeEvidence` / `assertMiseActionTriggerType`
- Additive BEFORE INSERT OR UPDATE tip + NOT VALID CHECK requiring
  `trigger_type is null or trigger_type = btrim(trigger_type)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite `decide_mise_action` or
  `service_record_mise_action_failure`
- Does not require `trigger_type` (null remains valid)
- Does not cover `trigger_reference` (owned by #1410) or `idempotency_key`
  (owned by #1387)

## Alone-OK

Orthogonal to #1382–#1425 (including mise_actions.idempotency_key #1387,
trigger_reference #1410, and activity_events.trigger_type #1423). Soft additive
with mise_actions.trigger_type cntrl locale pin #577.

## Verification

- `npm run typecheck` — passed
- focused suite 4/4 — passed
  (`miseActionTriggerTypePaddedIdentityKeyEvidence`)
- `npm test` → 687 / 680 pass / 0 fail / 7 cancelled
  (pre-existing `recalculationCycles` withTimeout hang)
- `npm run security:static` + `security:backend` + `design:static` — passed
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
