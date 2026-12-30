# Soft-seq ready cut: action-outcome padded identity key evidence

Date: 2026-12-28 05:00Z  
Alone-OK / main tip superseded: **#1503** (ready re-cut of draft **#1388**)  
Soft-seq ready PR branch: `cursor/mise-action-outcome-padded-soft-seq-ready`  
Stacked on tip **#1876** @ `10c37b97` (`cursor/mise-supplier-confirmation-idempotency-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `722452b7` → `cc385a5d` + rename `f95dcd4b`

## Gap

`public.action_outcomes.idempotency_key` is NOT NULL with a
`length(trim(...))` CHECK on current main. Hosted writers typically stamp
unpadded `format(...)` keys such as `supplier_delivery_outcome:<uuid>`, but
every other insert path (service_role direct inserts, future writers) can still
stamp leading/trailing whitespace onto that column.

Padded non-empty values pass the length CHECK, so the unique index invents a
parallel identity beside the unpadded hosted row. Replay then conflicts with the
hosted store.

This tip fails closed when the identity key retains leading/trailing
whitespace. Blank and whitespace-only values remain owned by the existing
length CHECK. Length bounds stay with their own tips. Writers such as
`record_supplier_delivery` are not rewritten.

## Soft-seq recon

- Cherry-pick of `722452b7` onto tip **#1876** was clean (domain module,
  migration, pgTAP, dedicated suite, automation report, plus small measureOutcome
  call-site stamps in miseActions/demoRepository and three existing suites).
- Migration `20261130190000` →
  `20261211230000_action_outcome_padded_identity_key_evidence.sql`
  past tip supplier-confirmation idempotency padded `20261211220000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has inventory / confirmation_reference / mise-action trigger_type /
  restaurant-memory / supplier-confirmation idempotency padded evidence on other
  tables or columns; this cut is the orthogonal `action_outcomes.idempotency_key`
  tip. Function/trigger/constraint names do not collide.

## Alone-OK

Orthogonal to tip stack through #1876 (supplier-confirmation idempotency padded /
restaurant-memory padded / modifier-recipe-adjustment padded /
operational-issue padded / recalculation padded / purchase-decision padded /
POS location padded / purchase-line unit/pack / normalized_item_key /
supplier item unique-key / supplier_sku / mise action trigger_type /
supplier confirmation reference / inventory actor_user_id / transfer-reason /
other-reason note / padded inventory identity / blank source_reference /
source allowlists / purchase-line consistency_flags / recorded_by /
supersede-target / credit-memo / credit-link / prediction facts). Soft
additive with existing action-outcome locale/cntrl tips on the same column.
Orthogonal to remaining padded tips mise-action / restaurant-task /
supplier-delivery / finding-decision / activity-event #1504–#1508. Leave alone
stockout reason #1541 (needs UI #366), receive #670/#1108–#1109, and approval
pairing #1365/#1366. Do not also merge #1503/#1388 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `actionOutcomePaddedIdentityKeyEvidence` suite — 7/7 passed
- related padded-identity / unpadded suites — 89/89 passed (including dedicated)
- `npm test` — 1571 total / 1571 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **25**
- pgTAP plan=8 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1876** → this soft-seq PR (close #1503/#1388 when this lands; do not also
merge #1503; this already includes #1876…#1690).
