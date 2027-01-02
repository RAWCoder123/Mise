# Soft-seq ready cut: supplier-confirmation idempotency padded identity key evidence

Date: 2026-12-28 04:00Z  
Alone-OK / main tip superseded: **#1502** (ready re-cut of draft **#1389**)  
Soft-seq ready PR branch: `cursor/mise-supplier-confirmation-idempotency-padded-soft-seq-ready`  
Stacked on tip **#1875** @ `31a369e4` (`cursor/mise-restaurant-memory-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `47c8546e` → `1fd7d57a` + rename `a23a2212`

## Gap

`public.supplier_order_confirmations.idempotency_key` is NOT NULL with a
`length(trim(...))` CHECK on current main. Hosted
`private.service_record_supplier_confirmation` already trims
`p_idempotency_key` before insert (`left(trim(...), 240)`), but every other
insert path (service_role direct inserts, future writers) can still stamp
leading/trailing whitespace onto that column.

Padded non-empty values pass the length CHECK, so the unique index on
`(restaurant_id, idempotency_key)` invents a parallel identity beside the
trimmed hosted row. Replay then conflicts with the hosted store.

This tip fails closed when the identity key retains leading/trailing
whitespace. Blank and whitespace-only values remain owned by the existing
length CHECK. Length bounds stay with their own tips. The record RPC is not
rewritten.

## Soft-seq recon

- Cherry-pick of `47c8546e` onto tip **#1875** was clean (new domain module,
  migration, pgTAP, dedicated suite, automation report only).
- Migration `20261130200000` →
  `20261211220000_supplier_confirmation_padded_identity_key_evidence.sql`
  past tip restaurant-memory padded `20261211210000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has confirmation_reference padded evidence
  (`20261211100000` / soft-seq #1864); this cut is the orthogonal
  `idempotency_key` tip. Function/trigger/constraint names do not collide.

## Alone-OK

Orthogonal to tip stack through #1875 (restaurant-memory padded /
modifier-recipe-adjustment padded / operational-issue padded /
recalculation padded / purchase-decision padded / POS location padded /
purchase-line unit/pack / normalized_item_key / supplier item unique-key /
supplier_sku / mise action trigger_type / supplier confirmation reference /
inventory actor_user_id / transfer-reason / other-reason note / padded
inventory identity / blank source_reference / source allowlists /
purchase-line consistency_flags / recorded_by / supersede-target /
credit-memo / credit-link / prediction facts). Soft additive with #459
(COLLATE C pin on the same column). Orthogonal to remaining padded tips
action-outcome / mise-action / restaurant-task / supplier-delivery /
finding-decision / activity-event #1503–#1508. Leave alone stockout reason
#1541 (needs UI #366), receive #670/#1108–#1109, and approval pairing
#1365/#1366. Do not also merge #1502/#1389 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `supplierConfirmationPaddedIdentityKeyEvidence` suite — 7/7 passed
- related padded-identity / unpadded suites — 91/91 passed (including dedicated)
- `npm test` — 1564 total / 1564 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **25**
- pgTAP plan=8 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1875** → this soft-seq PR (close #1502/#1389 when this lands; do not also
merge #1502; this already includes #1875…#1690).
