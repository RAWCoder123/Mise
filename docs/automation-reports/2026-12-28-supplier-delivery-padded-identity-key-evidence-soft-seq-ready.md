# Soft-seq ready cut: supplier-delivery padded identity key evidence

Date: 2026-12-28 09:00Z  
Alone-OK / main tip superseded: **#1507** (ready re-cut of draft **#1384**)  
Soft-seq ready PR branch: `cursor/mise-supplier-delivery-padded-soft-seq-ready`  
Stacked on tip **#1880** @ `dcf9dd16` (`cursor/mise-activity-event-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `8c560fa2` → `a8bb4e34` + rename `93b10ced`

## Gap

`public.supplier_deliveries.client_delivery_id` and `idempotency_key` are NOT
NULL with `length(trim(...))` CHECKs on current main. Hosted
`record_supplier_delivery` already trims those identity keys before insert, but
every other insert path (service_role direct inserts, future writers) can still
stamp leading/trailing whitespace onto those columns.

Padded non-empty values pass the length CHECK, so unique indexes invent a
parallel identity beside the trimmed RPC row. Replay then conflicts with the
hosted trim store.

This tip fails closed when either identity key retains leading/trailing
whitespace. Blank and whitespace-only values remain owned by the existing
length CHECK. Length bounds stay with their own tips.
`record_supplier_delivery` is not rewritten.

## Soft-seq recon

- Cherry-pick of `8c560fa2` onto tip **#1880** was clean (domain module,
  migration, pgTAP, dedicated suite, automation report, plus
  `resolveSupplierDeliveryClientId` / deliveries application call-site stamps).
- Migration `20261130150000` →
  `20261211270000_supplier_delivery_padded_identity_key_evidence.sql`
  past tip activity-event padded `20261211260000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has activity-event / finding-decision / mise-action /
  action-outcome / supplier-confirmation / restaurant-memory /
  modifier-recipe-adjustment / operational-issue / recalculation /
  purchase-decision / POS location / purchase-line / supplier item /
  inventory padded evidence on other tables or columns; this cut is the
  orthogonal `supplier_deliveries` client_delivery_id / idempotency_key tip.
  Function/trigger/constraint names do not collide.

## Alone-OK

Orthogonal to tip stack through #1880 (activity-event padded / finding-decision
padded / mise-action padded / action-outcome padded / supplier-confirmation
idempotency padded / restaurant-memory padded / modifier-recipe-adjustment
padded / operational-issue padded / recalculation padded / purchase-decision
padded / POS location padded / purchase-line unit/pack / normalized_item_key /
supplier item unique-key / supplier_sku / mise action trigger_type /
supplier confirmation reference / inventory actor_user_id / transfer-reason /
other-reason note / padded inventory identity / blank source_reference /
source allowlists / purchase-line consistency_flags / recorded_by /
supersede-target / credit-memo / credit-link / prediction facts). Soft
additive with existing supplier-delivery locale/cntrl tips on the same
columns. Orthogonal to remaining padded tip restaurant-task #1508. Leave alone
stockout reason #1541 (needs UI #366), receive #670/#1108–#1109, and approval
pairing #1365/#1366. Do not also merge #1507/#1384 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `supplierDeliveryPaddedIdentityKeyEvidence` suite — 7/7 passed
- related padded-identity / unpadded / supplier-delivery suites — 148/148
  passed (including dedicated)
- `npm test` — 1600 total / 1593 pass / 0 fail / 7 cancelled (pre-existing
  withTimeout / recalculationCycles #1183)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **32**
- pgTAP plan=10 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1880** → this soft-seq PR (close #1507/#1384 when this lands; do not also
merge #1507; this already includes #1880…#1690).
