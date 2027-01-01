# Soft-seq ready cut: finding-decision padded identity key evidence

Date: 2026-12-28 07:00Z  
Alone-OK / main tip superseded: **#1505** (ready re-cut of draft **#1385**)  
Soft-seq ready PR branch: `cursor/mise-finding-decision-padded-soft-seq-ready`  
Stacked on tip **#1878** @ `e3a31e50` (`cursor/mise-action-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `67ef3688` → `d5acf9da` + rename `50725a97`

## Gap

`public.operational_finding_decisions.client_event_id` and `idempotency_key`
are NOT NULL with `length(trim(...))` CHECKs on current main. Hosted
`record_operational_finding_decision` already trims both identity keys before
insert, but every other insert path (service_role direct inserts, future
writers) can still stamp leading/trailing whitespace onto those columns.

Padded non-empty values pass the length CHECKs, so the unique indexes on
`(restaurant_id, client_event_id)` and `(restaurant_id, idempotency_key)`
invent a parallel identity beside the trimmed RPC row. Replay then conflicts
with the hosted trim store.

This tip fails closed when either identity key retains leading/trailing
whitespace. Blank and whitespace-only values remain owned by the existing
length CHECKs. Length bounds stay with their own tips.
`record_operational_finding_decision` is not rewritten.

## Soft-seq recon

- Cherry-pick of `67ef3688` onto tip **#1878** was clean (domain module,
  migration, pgTAP, dedicated suite, automation report, plus
  `normalizeOperationalFindingDecisionInput` call-site stamps in
  `operationalFindingDecisions.ts`).
- Migration `20261130160000` →
  `20261211250000_finding_decision_padded_identity_key_evidence.sql`
  past tip mise-action padded `20261211240000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has inventory / confirmation_reference / mise-action trigger_type /
  restaurant-memory / supplier-confirmation / action-outcome / mise-action
  padded evidence on other tables or columns; this cut is the orthogonal
  `operational_finding_decisions` client_event_id / idempotency_key tip.
  Function/trigger/constraint names do not collide.

## Alone-OK

Orthogonal to tip stack through #1878 (mise-action padded / action-outcome
padded / supplier-confirmation idempotency padded / restaurant-memory padded /
modifier-recipe-adjustment padded / operational-issue padded / recalculation
padded / purchase-decision padded / POS location padded / purchase-line
unit/pack / normalized_item_key / supplier item unique-key / supplier_sku /
mise action trigger_type / supplier confirmation reference / inventory
actor_user_id / transfer-reason / other-reason note / padded inventory
identity / blank source_reference / source allowlists / purchase-line
consistency_flags / recorded_by / supersede-target / credit-memo /
credit-link / prediction facts). Soft additive with existing finding-decision
locale/cntrl tips on the same columns. Orthogonal to remaining padded tips
activity-event / supplier-delivery / restaurant-task #1506–#1508. Leave alone
stockout reason #1541 (needs UI #366), receive #670/#1108–#1109, and approval
pairing #1365/#1366. Do not also merge #1505/#1385 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `findingDecisionPaddedIdentityKeyEvidence` suite — 7/7 passed
- related padded-identity / unpadded / finding / miseActions suites — 135/135
  passed (including dedicated)
- `npm test` — 1586 total / 1586 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **31**
- pgTAP plan=10 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1878** → this soft-seq PR (close #1505/#1385 when this lands; do not also
merge #1505; this already includes #1878…#1690).
