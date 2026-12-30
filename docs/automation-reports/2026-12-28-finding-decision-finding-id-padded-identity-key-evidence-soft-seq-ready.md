# Soft-seq ready cut: finding-decision finding_id padded identity key evidence

Date: 2026-12-28 12:00Z  
Alone-OK / main tip superseded: **#1511** (ready re-cut of **#1422**)  
Soft-seq ready PR branch: `cursor/mise-finding-decision-finding-id-padded-soft-seq-ready`  
Stacked on tip **#1883** @ `918fbe16` (`cursor/mise-activity-trigger-type-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `ecfa829c` → `fae75b75` + rename `b543011d`

## Gap

`public.operational_finding_decisions.finding_id` is NOT NULL text bounded only by
`length(trim(...)) between 8 and 240` on current main. Leading / trailing
whitespace around an otherwise valid finding id is accepted. Hosted
`public.record_operational_finding_decision` already trims `p_finding_id`
before insert and exact-equals the trimmed value on idempotent replay
(`existing_decision.finding_id = trim(p_finding_id)`). The restaurant+finding
lookup index also stores the raw column value.

Trusted direct inserts, fixtures, and future writers can still stamp padding
and invent a durable finding identity that no longer exact-equals sibling
finding ids used for audit replay, filtering, and manager-feedback matching.

This tip fails closed when `finding_id` retains leading/trailing whitespace.
Blank / short-after-trim values remain owned by the existing length CHECK.
Length / ASCII / cntrl locale pins stay with their own tips (including open
#442). The record RPC is not rewritten. Client event / idempotency padded
identity remains owned by #1385 / tip #1879.

## Soft-seq recon

- Cherry-pick of `ecfa829c` onto tip **#1883** was clean (domain module,
  migration, pgTAP, dedicated suite, automation report).
- Migration `20261202050000` →
  `20261211300000_finding_decision_finding_id_padded_identity_key_evidence.sql`
  past tip activity-event trigger_type padded `20261211290000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has finding-decision client_event_id / idempotency_key padded
  evidence (`20261211250000`); this cut is the orthogonal `finding_id` column
  tip. Function/trigger/constraint names do not collide.

## Alone-OK

Orthogonal to tip stack through #1883 (activity-event trigger_type padded /
restaurant-task padded / supplier-delivery padded / activity-event idempotency
padded / finding-decision client/idempotency padded / mise-action padded /
action-outcome padded / supplier-confirmation idempotency padded /
restaurant-memory padded / modifier-recipe-adjustment padded /
operational-issue padded / recalculation padded / purchase-decision padded /
POS location padded / purchase-line unit/pack / normalized_item_key / supplier
item unique-key / supplier_sku / mise action trigger_type / supplier
confirmation reference / inventory actor_user_id / transfer-reason /
other-reason note / padded inventory identity / blank source_reference /
source allowlists / purchase-line consistency_flags / recorded_by /
supersede-target / credit-memo / credit-link / prediction facts). Soft
additive with finding_id locale/shape pin #442 and with finding-decision
client/idempotency padded #1505/#1879. Leave alone stockout reason #1541
(needs UI #366), receive #670/#1108–#1109, and approval pairing #1365/#1366.
Do not also merge #1511/#1422 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `findingDecisionFindingIdPaddedIdentityKeyEvidence` — 4/4 passed
- related finding / padded-identity / trigger / identity suites — 177/177
  passed (including dedicated)
- `npm test` — 1616 total / 1609 pass / 0 fail / 7 cancelled
  (pre-existing `recalculationCycles` `withTimeout` cancelledByParent / #1183)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **29**
- pgTAP plan=11 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1883** → this soft-seq PR (close #1511/#1422 when this lands; do not also
merge #1511; this already includes #1883…#1690).
