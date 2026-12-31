# Soft-seq ready cut: restaurant-task padded identity key evidence

Date: 2026-12-28 10:00Z  
Alone-OK / main tip superseded: **#1508** (ready re-cut of draft **#1383**)  
Soft-seq ready PR branch: `cursor/mise-restaurant-task-padded-soft-seq-ready`  
Stacked on tip **#1881** @ `eddc5ffd` (`cursor/mise-supplier-delivery-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `520721cb` → `44f47728` + rename `6bdd4588`

## Gap

`public.restaurant_tasks.client_task_id` is NOT NULL with a `length(trim(...))`
CHECK on current main, and present `source_reference` values use the same length
shape. Hosted `create_restaurant_task` already trims `p_client_task_id` and
nullif-trims `p_source_reference` before insert, but every other insert path
(service_role direct inserts, future writers) can still stamp leading/trailing
whitespace onto those identity columns.

Padded non-empty values pass the length CHECK, so the unique index on
`(restaurant_id, client_task_id)` invents a parallel identity beside the trimmed
RPC row. Replay then conflicts with the hosted trim store. Present
`source_reference` padding invents a parallel provenance label beside null or
the trimmed reference.

This tip fails closed when `client_task_id` retains leading/trailing whitespace,
or when `source_reference` is present but blank after trim or padded. Blank and
whitespace-only `client_task_id` values remain owned by the existing length
CHECK. Length bounds stay with their own tips. `create_restaurant_task` is not
rewritten.

## Soft-seq recon

- Cherry-pick of `520721cb` onto tip **#1881** was clean (domain module,
  migration, pgTAP, dedicated suite, automation report, plus
  `normalizeCreateRestaurantTaskInput` call-site stamps).
- Migration `20261130140000` →
  `20261211280000_restaurant_task_padded_identity_key_evidence.sql`
  past tip supplier-delivery padded `20261211270000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has supplier-delivery / activity-event / finding-decision /
  mise-action / action-outcome / supplier-confirmation / restaurant-memory /
  modifier-recipe-adjustment / operational-issue / recalculation /
  purchase-decision / POS location / purchase-line / supplier item /
  inventory padded evidence on other tables or columns; this cut is the
  orthogonal `restaurant_tasks` client_task_id / source_reference tip.
  Function/trigger/constraint names do not collide.

## Alone-OK

Orthogonal to tip stack through #1881 (supplier-delivery padded / activity-event
padded / finding-decision padded / mise-action padded / action-outcome padded /
supplier-confirmation idempotency padded / restaurant-memory padded /
modifier-recipe-adjustment padded / operational-issue padded / recalculation
padded / purchase-decision padded / POS location padded / purchase-line
unit/pack / normalized_item_key / supplier item unique-key / supplier_sku /
mise action trigger_type / supplier confirmation reference / inventory
actor_user_id / transfer-reason / other-reason note / padded inventory identity
/ blank source_reference / source allowlists / purchase-line consistency_flags /
recorded_by / supersede-target / credit-memo / credit-link / prediction facts).
Soft additive with existing restaurant-task locale/cntrl tips on the same
columns. Leave alone stockout reason #1541 (needs UI #366), receive
#670/#1108–#1109, and approval pairing #1365/#1366. Do not also merge
#1508/#1383 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `restaurantTaskPaddedIdentityKeyEvidence` + `restaurantTasks` —
  16/16 passed
- related padded-identity / unpadded / restaurant-task suites — 134/134 passed
  (including dedicated)
- `npm test` — 1608 total / 1608 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **36**
- pgTAP plan=10 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1881** → this soft-seq PR (close #1508/#1383 when this lands; do not also
merge #1508; this already includes #1881…#1690).
