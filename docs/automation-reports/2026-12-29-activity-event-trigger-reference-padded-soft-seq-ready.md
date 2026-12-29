# Soft-seq ready cut: activity event trigger_reference padded identity

Date: 2026-12-29 03:00Z  
Alone-OK / main tip superseded: **#1481** (ready re-cut of **#1412**)  
Soft-seq ready PR branch: `cursor/mise-activity-trigger-reference-padded-soft-seq-ready`  
Stacked on tip **#1898** @ `78fbc905` (`cursor/mise-restaurant-memory-rule-reference-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `467ec213` + migration rename

## Gap

`public.activity_events.trigger_reference` is nullable text with no shape CHECK
on current main. Leading / trailing whitespace and whitespace-only values are
accepted. Hosted `private.append_activity_event` (via
`public.service_append_activity_event`) stamps
`nullif(left(trim(p_trigger_reference), 240), '')` so the happy path stores a
trimmed correlational trigger identity (or null when unset / blank). Trusted
direct service_role / superuser inserts, fixtures, and future writers can still
stamp padding and invent a durable trigger identity that no longer exact-equals
the provider event / sibling `mise_actions.trigger_reference` / operating-plan
correlation used for audit replay.

This tip fails closed at the database boundary for every insert path when a
non-null `trigger_reference` retains leading/trailing whitespace. Null remains
a valid unset trigger identity. Length / ASCII / cntrl locale pins stay with
their own tips (including open #571 and #1197). Idempotency-key padding stays
with tip #1880 / #1386. Append RPCs are not rewritten. `activity_events` remains
append-only; this tip is BEFORE INSERT only.

## Soft-seq recon

- Cherry-pick of `467ec213` onto tip **#1898** applied cleanly (no conflicts).
- Migration `20261201200000` →
  `20261211450000_activity_event_trigger_reference_padded_identity_key_evidence.sql`
  past tip restaurant memory rule_reference padded `20261211440000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has activity_events idempotency_key padded (#1880 /
  `20261211260000`), trigger_type padded (#1883 / `20261211290000`),
  error_code padded (#1887 / `20261211330000`), related_entity_type padded
  (#1895 / `20261211410000`), sequence_id padded (#1896 / `20261211420000`),
  and related_entity_id padded (#1897 / `20261211430000`). Different columns /
  trigger / constraint names; soft additive on the happy path (trimmed or null
  `trigger_reference` with tip-compliant sibling columns still pass).
- Tip also has mise_actions.trigger_reference padded (#1888 /
  `20261211340000`) — sibling table, soft additive.
- Tip activity_event suites omit `trigger_reference` (null) — no leave-alone
  retarget required.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with activity_events.trigger_reference cntrl locale pin #571
  and ASCII-C pin #1197.

## Alone-OK

Orthogonal to tip stack through #1898 (restaurant memory rule_reference padded /
activity related_entity_id padded / activity sequence_id padded / activity
related_entity_type padded / Gmail OAuth failure_code padded / Square OAuth
failure_code padded / operational-issue related-entity padded / purchase-line
raw description unpadded / purchase-line document reference padded / POS
integration external_location_id padded / mise-action trigger_reference padded
/ activity-event error_code padded / mise-action error_code padded /
supplier-email last_error_code padded / finding-decision finding_id padded /
activity-event trigger_type padded / restaurant-task padded / supplier-delivery
padded / activity-event idempotency padded / finding-decision
client/idempotency padded / mise-action idempotency padded / action-outcome
padded / supplier-confirmation idempotency padded / restaurant-memory
dedupe_key padded / modifier-recipe-adjustment padded / operational-issue
dedupe_key padded / recalculation padded / purchase-decision padded / POS
location padded / purchase-line unit/pack / normalized_item_key / supplier item
unique-key / supplier_sku / mise action trigger_type / supplier confirmation
reference / inventory actor_user_id / transfer-reason / other-reason note /
padded inventory identity / blank source_reference / source allowlists /
purchase-line consistency_flags / recorded_by / supersede-target / credit-memo
/ credit-link / prediction facts / supplier-email failure-evidence /
mise_actions failure-evidence / Square OAuth failure / failed_at / claimed_at
evidence / Gmail OAuth failure / failed_at / claimed_at evidence). Soft
additive with trigger_reference cntrl locale pin #571 and ASCII-C pin #1197.
Leave alone stockout reason #1541 (needs UI #366), receive #670/#1108–#1109,
and approval pairing #1365/#1366. Do not also merge #1481/#1412 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `activityEventTriggerReferencePaddedIdentityKeyEvidence` — 4/4 passed
- related padded-identity / failure-evidence / unpadded / blank-source suites —
  225/225 passed (including dedicated)
- `npm test` — 1677 total / 1670 pass / 0 fail / 7 cancelled
  (tip #1898 @ `78fbc905` recorded 1673/1666/0/7; +4 dedicated; 7 cancelled
  match inherited recalculationCycles pattern)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **32**
- pgTAP plan=11 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1898** → this soft-seq PR (close #1481/#1412 when this lands; do not also
merge #1481; this already includes #1898…#1690).
