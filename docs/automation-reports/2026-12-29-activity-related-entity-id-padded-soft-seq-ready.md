# Soft-seq ready cut: activity event related_entity_id padded identity

Date: 2026-12-29 01:00Z  
Alone-OK / main tip superseded: **#1479** (ready re-cut of **#1414**)  
Soft-seq ready PR branch: `cursor/mise-activity-related-entity-id-padded-soft-seq-ready`  
Stacked on tip **#1896** @ `a81b45cf` (`cursor/mise-activity-sequence-id-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `b8744666` + migration rename

## Gap

`public.activity_events.related_entity_id` is nullable text with no shape CHECK on
current main. Leading / trailing whitespace and whitespace-only values are
accepted. Hosted `private.append_activity_event` (via
`public.service_append_activity_event`) stamps
`nullif(left(trim(p_related_entity_id), 240), '')` so the happy path stores a
trimmed correlational related-entity identity (or null when unset / blank).
Trusted direct service_role / superuser inserts, fixtures, and future writers
can still stamp padding and invent a durable related-entity identity that no
longer exact-equals the sibling `operational_issues.related_entity_id` /
restaurant_tasks / `mise_actions` correlation used for audit replay.

This tip fails closed when a non-null `related_entity_id` retains
leading/trailing whitespace. Null remains a valid unset related-entity
identity. Length / ASCII-class / cntrl locale pins stay with their own tips
(including open #573 and #1198). Append RPCs are not rewritten.

## Soft-seq recon

- Cherry-pick of `b8744666` onto tip **#1896** applied cleanly (no conflicts).
- Migration `20261201220000` →
  `20261211430000_activity_event_related_entity_id_padded_identity_key_evidence.sql`
  past tip activity sequence_id padded `20261211420000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has activity_events idempotency_key padded (#1880 /
  `20261211260000`), trigger_type padded (#1883 / `20261211290000`),
  error_code padded (#1887 / `20261211330000`), related_entity_type padded
  (#1895 / `20261211410000`), and sequence_id padded (#1896 /
  `20261211420000`). Different columns / trigger / constraint names; soft
  additive on the happy path (trimmed related_entity_id with trimmed sibling
  identity columns still pass).
- Dedicated fixtures stamp trimmed `related_entity_type`, `trigger_type`, and
  `idempotency_key` and omit `sequence_id` / `error_code` (null), so
  alphabetical BEFORE INSERT tip siblings cannot shadow the exact
  related_entity_id error.
- Tip activity_event suites stamp trimmed `related_entity_id` (or omit it);
  no leave-alone retarget required. Tip operational_issues related-entity
  padded (#1892) is a different table.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with activity_events.related_entity_id cntrl locale pin #573
  and ASCII-C pin #1198.

## Alone-OK

Orthogonal to tip stack through #1896 (activity sequence_id padded / activity
related_entity_type padded / Gmail OAuth failure_code padded / Square OAuth
failure_code padded / operational-issue related-entity padded / purchase-line
raw description unpadded / purchase-line document reference padded / POS
integration external_location_id padded / mise-action trigger_reference padded
/ activity-event error_code padded / mise-action error_code padded /
supplier-email last_error_code padded / finding-decision finding_id padded /
activity-event trigger_type padded / restaurant-task padded /
supplier-delivery padded / activity-event idempotency padded /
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
claimed_at evidence). Soft additive with related_entity_id cntrl locale pin
#573 and ASCII-C pin #1198. Leave alone stockout reason #1541 (needs UI #366),
receive #670/#1108–#1109, and approval pairing #1365/#1366. Do not also merge
#1479/#1414 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `activityEventRelatedEntityIdPaddedIdentityKeyEvidence` — 4/4 passed
- related padded-identity / failure-evidence / unpadded / blank-source suites —
  217/217 passed (including dedicated)
- `npm test` — 1669 total / 1662 pass / 0 fail / 7 cancelled
  (tip #1896 @ `a81b45cf` recorded 1665/1665/0/0; +4 dedicated; 7 cancelled
  match inherited recalculationCycles pattern seen on tip #1894)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **32**
- pgTAP plan=11 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1896** → this soft-seq PR (close #1479/#1414 when this lands; do not also
merge #1479; this already includes #1896…#1690).
