# Soft-seq ready cut: operational-issue related-entity padded identity

Date: 2026-12-28 20:00Z  
Alone-OK / main tip superseded: **#1474** (ready re-cut of **#1424**)  
Soft-seq ready PR branch: `cursor/mise-operational-issue-related-entity-padded-soft-seq-ready`  
Stacked on tip **#1891** @ `312f1c63` (`cursor/mise-purchase-line-raw-description-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `0154525a` + migration rename past tip

## Gap

`public.operational_issues.related_entity_id` and `related_entity_type` are
nullable text identity keys used for correlational audit replay beside sibling
`activity_events` related-entity keys. Hosted
`private.capture_operational_activity` (purchase_recommendations sync) stamps
literal `inventory_item` and `inventory_item_id::text`, so the happy path stores
trimmed correlational related-entity identities. On current main (and tip before
this cut), there is no shape CHECK on those columns, so trusted direct
service_role / superuser inserts, fixtures, and future writers can still stamp
padding and invent durable related-entity identities that no longer exact-equal
sibling activity correlation used for audit replay and filtering.

This tip fails closed when a non-null `related_entity_id` or
`related_entity_type` retains leading/trailing whitespace. Null remains a valid
unset related-entity identity. Length / ASCII / cntrl locale pins stay with
their own tips. Dedupe-key padding stays with tip #1873 / #1499. The
purchase_recommendations sync trigger is not rewritten.

## Soft-seq recon

- Cherry-pick of `0154525a` onto tip **#1891** applied cleanly (no conflicts).
- Migration `20261202070000` →
  `20261211380000_operational_issue_related_entity_padded_identity_key_evidence.sql`
  past tip purchase-line raw description unpadded `20261211370000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has operational-issue `dedupe_key` padded (#1873 / migration
  `20261211190000`); this tip targets `related_entity_id` /
  `related_entity_type` (different columns / constraint / trigger / function
  names). Soft additive with that tip. Tip operational-issue dedupe_key probes
  already use trimmed `related_entity_id` / `related_entity_type` for direct
  inserts. No probe retarget was required.
- Function/trigger/constraint names do not collide with tip stack.

## Alone-OK

Orthogonal to tip stack through #1891 (purchase-line raw description unpadded /
purchase-line document reference padded / POS integration external_location_id
padded / mise-action trigger_reference padded / activity-event error_code padded
/ mise-action error_code padded / supplier-email last_error_code padded /
finding-decision finding_id padded / activity-event trigger_type padded /
restaurant-task padded / supplier-delivery padded / activity-event idempotency
padded / finding-decision client/idempotency padded / mise-action idempotency
padded / action-outcome padded / supplier-confirmation idempotency padded /
restaurant-memory padded / modifier-recipe-adjustment padded / operational-issue
dedupe_key padded / recalculation padded / purchase-decision padded / POS
location padded / purchase-line unit/pack / normalized_item_key / supplier item
unique-key / supplier_sku / mise action trigger_type / supplier confirmation
reference / inventory actor_user_id / transfer-reason / other-reason note /
padded inventory identity / blank source_reference / source allowlists /
purchase-line consistency_flags / recorded_by / supersede-target / credit-memo /
credit-link / prediction facts / supplier-email failure-evidence / mise_actions
failure-evidence). Soft additive with open related_entity_id cntrl locale pin
#617 and related_entity_type cntrl locale pin #616. Leave alone stockout reason
#1541 (needs UI #366), receive #670/#1108–#1109, and approval pairing
#1365/#1366. Do not also merge #1474/#1424 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `operationalIssueRelatedEntityPaddedIdentityKeyEvidence` — 6/6 passed
- related padded-identity / failure-evidence / unpadded / blank-source /
  operationalIssue / purchaseLine suites — 322/322 passed (including dedicated)
- `npm test` — 1649 total / 1642 pass / 0 fail / 7 cancelled
  (same 7 pre-existing `recalculationCycles` `cancelledByParent` cases as tip
  #1891 @ `312f1c63`, which runs 1643/1636/0/7; this tip adds exactly +6 pass)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **48**
- pgTAP plan=15 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1891** → this PR (close #1474/#1424 when this lands; do not also merge
#1474; this already includes #1891…#1690).
