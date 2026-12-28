# Soft-seq ready cut: activity event related_entity_type padded identity

Date: 2026-12-28 23:00Z  
Alone-OK / main tip superseded: **#1477** (ready re-cut of **#1416**)  
Soft-seq ready PR branch: `cursor/mise-activity-related-entity-type-padded-soft-seq-ready`  
Stacked on tip **#1894** @ `c7b0437b` (`cursor/mise-gmail-oauth-failure-code-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `138464c4` + migration rename

## Gap

`public.activity_events.related_entity_type` is nullable text with no shape
CHECK on current main. Leading / trailing whitespace and whitespace-only values
are accepted. Hosted `private.append_activity_event` (via
`public.service_append_activity_event`) stamps
`nullif(left(trim(p_related_entity_type), 80), '')`, so the happy path stores a
trimmed related-entity type label (or null when unset / blank). Trusted direct
service_role / superuser inserts, fixtures, and future writers can still stamp
padding and invent a durable related-entity type label that no longer
exact-equals sibling `operational_issues.related_entity_type` /
`ActivityRelatedEntityType` vocabulary used for audit replay and filtering.

This tip fails closed when a non-null `related_entity_type` retains
leading/trailing whitespace. Null remains a valid unset related-entity type.
Length / ASCII-class / cntrl locale pins stay with their own tips (including
open #572 and #1200). Append RPCs are not rewritten.

## Soft-seq recon

- Cherry-pick of `138464c4` onto tip **#1894** applied cleanly (no conflicts).
- Migration `20261201233000` →
  `20261211410000_activity_event_related_entity_type_padded_identity_key_evidence.sql`
  past tip Gmail OAuth failure_code padded `20261211400000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has activity_events idempotency_key padded (#1880 /
  `20261211260000`), trigger_type padded (#1883 / `20261211290000`), and
  error_code padded (#1887 / `20261211330000`). Different columns / trigger /
  constraint names; soft additive on the happy path (trimmed related_entity_type
  with trimmed sibling identity columns still pass).
- Tip activity_event suites already stamp trimmed `related_entity_type` (or omit
  it). No whitespace-only leave-alone probes needed retargeting.
- Soft additive with tip operational_issues related-entity padded (#1892 /
  #1474 / `20261211380000`) on a different table.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with activity_events.related_entity_type cntrl locale pin #572
  and ASCII-C pin #1200.

## Alone-OK

Orthogonal to tip stack through #1894 (Gmail OAuth failure_code padded / Square
OAuth failure_code padded / operational-issue related-entity padded /
purchase-line raw description unpadded / purchase-line document reference
padded / POS integration external_location_id padded / mise-action
trigger_reference padded / activity-event error_code padded / mise-action
error_code padded / supplier-email last_error_code padded / finding-decision
finding_id padded / activity-event trigger_type padded / restaurant-task
padded / supplier-delivery padded / activity-event idempotency padded /
finding-decision client/idempotency padded / mise-action idempotency padded /
action-outcome padded / supplier-confirmation idempotency padded /
restaurant-memory padded / modifier-recipe-adjustment padded /
operational-issue dedupe_key padded / recalculation padded / purchase-decision
padded / POS location padded / purchase-line unit/pack / normalized_item_key /
supplier item unique-key / supplier_sku / mise action trigger_type / supplier
confirmation reference / inventory actor_user_id / transfer-reason /
other-reason note / padded inventory identity / blank source_reference /
source allowlists / purchase-line consistency_flags / recorded_by /
supersede-target / credit-memo / credit-link / prediction facts /
supplier-email failure-evidence / mise_actions failure-evidence / Square OAuth
failure / failed_at / claimed_at evidence / Gmail OAuth failure / failed_at /
claimed_at evidence). Soft additive with related_entity_type cntrl locale pin
#572 and ASCII-C pin #1200. Leave alone stockout reason #1541 (needs UI #366),
receive #670/#1108–#1109, and approval pairing #1365/#1366. Do not also merge
#1477/#1416 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `activityEventRelatedEntityTypePaddedIdentityKeyEvidence` — 4/4 passed
- related padded-identity / failure-evidence / unpadded / blank-source suites —
  209/209 passed (including dedicated)
- `npm test` — 1661 total / 1661 pass / 0 fail / 0 cancelled
  (tip #1894 @ `c7b0437b` recorded 1657/1650/0/7; +4 dedicated; inherited
  `recalculationCycles` cancelledByParent did not cancel in this run)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **32**
- pgTAP plan=11 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1894** → this soft-seq PR (close #1477/#1416 when this lands; do not also
merge #1477; this already includes #1894…#1690).
