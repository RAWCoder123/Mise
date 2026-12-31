# Soft-seq ready cut: activity event sequence_id padded identity

Date: 2026-12-29 00:00Z  
Alone-OK / main tip superseded: **#1478** (ready re-cut of **#1415**)  
Soft-seq ready PR branch: `cursor/mise-activity-sequence-id-padded-soft-seq-ready`  
Stacked on tip **#1895** @ `a891e86c` (`cursor/mise-activity-related-entity-type-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `0cf206f4` + migration rename

## Gap

`public.activity_events.sequence_id` is nullable text with no shape CHECK on
current main. Leading / trailing whitespace and whitespace-only values are
accepted. Hosted `private.append_activity_event` (via
`public.service_append_activity_event`) stamps
`nullif(left(trim(p_sequence_id), 240), '')` so the happy path stores a
trimmed operational-story sequence identity (or null when unset / blank).
Trusted direct service_role / superuser inserts, fixtures, and future writers
can still stamp padding and invent a durable sequence identity that no longer
exact-equals sibling activity rows grouped by `(restaurant_id, sequence_id)`
for Activity History replay.

This tip fails closed when a non-null `sequence_id` retains leading/trailing
whitespace. Null remains a valid unset sequence identity. Length / ASCII-class
/ cntrl locale pins stay with their own tips (including open #574). Append
RPCs are not rewritten.

## Soft-seq recon

- Cherry-pick of `0cf206f4` onto tip **#1895** applied cleanly (no conflicts).
- Migration `20261201230000` →
  `20261211420000_activity_event_sequence_id_padded_identity_key_evidence.sql`
  past tip activity related_entity_type padded `20261211410000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has activity_events idempotency_key padded (#1880 /
  `20261211260000`), trigger_type padded (#1883 / `20261211290000`),
  error_code padded (#1887 / `20261211330000`), and related_entity_type padded
  (#1895 / `20261211410000`). Different columns / trigger / constraint names;
  soft additive on the happy path (trimmed sequence_id with trimmed sibling
  identity columns still pass).
- Dedicated fixtures stamp trimmed `trigger_type` and `idempotency_key` and
  omit `related_entity_type` / `error_code` (null), so alphabetical BEFORE
  INSERT tip siblings cannot shadow the exact sequence_id error.
- Tip activity_event suites do not INSERT padded `sequence_id` leave-alones;
  no retarget required.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with activity_events.sequence_id cntrl locale pin #574.

## Alone-OK

Orthogonal to tip stack through #1895 (activity related_entity_type padded /
Gmail OAuth failure_code padded / Square OAuth failure_code padded /
operational-issue related-entity padded / purchase-line raw description
unpadded / purchase-line document reference padded / POS integration
external_location_id padded / mise-action trigger_reference padded /
activity-event error_code padded / mise-action error_code padded /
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
claimed_at evidence). Soft additive with sequence_id cntrl locale pin #574.
Leave alone stockout reason #1541 (needs UI #366), receive #670/#1108–#1109,
and approval pairing #1365/#1366. Do not also merge #1478/#1415 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `activityEventSequenceIdPaddedIdentityKeyEvidence` — 4/4 passed
- related padded-identity / failure-evidence / unpadded / blank-source suites —
  213/213 passed (including dedicated)
- `npm test` — 1665 total / 1665 pass / 0 fail / 0 cancelled
  (tip #1895 @ `a891e86c` recorded 1661/1661/0/0; +4 dedicated)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **32**
- pgTAP plan=11 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1895** → this soft-seq PR (close #1478/#1415 when this lands; do not also
merge #1478; this already includes #1895…#1690).
