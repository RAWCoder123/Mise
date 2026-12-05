# Mise action trigger_reference padded identity key evidence

Date: 2026-12-05  
Branch: `cursor/mise-actions-trigger-reference-padded-identity-key-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1410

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

Orthogonal to inventory #1382/#1509, restaurant-task #1383/#1508,
supplier-delivery #1384/#1507, finding-decision #1385/#1505, activity-event
#1386/#1506, mise-action #1387/#1504, activity trigger_reference #1412/#1481,
mise action rollback_reference #1411/#1482, mise action error_code #1418, and
POS integration external_location_id #1409. Soft additive with
trigger_reference cntrl locale pin #576.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed
  (`miseActionTriggerReferencePaddedIdentityKeyEvidence`)
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; plan=11 committed from
  assertion call sites
