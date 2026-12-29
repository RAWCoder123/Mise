# Soft-seq ready cut: mise-action padded identity key evidence

Date: 2026-12-28 06:00Z  
Alone-OK / main tip superseded: **#1504** (ready re-cut of draft **#1387**)  
Soft-seq ready PR branch: `cursor/mise-action-padded-soft-seq-ready`  
Stacked on tip **#1877** @ `1f2e6993` (`cursor/mise-action-outcome-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `320f699c` → `6110e65c` + rename `2bad4de5`

## Gap

`public.mise_actions.idempotency_key` is NOT NULL with a
`length(trim(...))` CHECK on current main. Hosted writers typically stamp
unpadded `format(...)` keys such as `send_supplier_order:<uuid>`, but every
other insert path (service_role direct inserts, future writers) can still stamp
leading/trailing whitespace onto that column.

Padded non-empty values pass the length CHECK, so the unique index invents a
parallel identity beside the unpadded hosted row. Replay then conflicts with the
hosted store.

This tip fails closed when the identity key retains leading/trailing
whitespace. Blank and whitespace-only values remain owned by the existing
length CHECK. Length bounds stay with their own tips. Writers such as
`decide_mise_action` / `service_record_mise_action_failure` are not rewritten.

## Soft-seq recon

- Cherry-pick of `320f699c` onto tip **#1877** was clean (domain module,
  migration, pgTAP, dedicated suite, automation report, plus small
  `createPreparedAction` call-site stamps in `miseActions.ts`).
- Migration `20261130180000` →
  `20261211240000_mise_action_padded_identity_key_evidence.sql`
  past tip action-outcome padded `20261211230000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has inventory / confirmation_reference / mise-action trigger_type /
  restaurant-memory / supplier-confirmation / action-outcome padded evidence on
  other tables or columns; this cut is the orthogonal
  `mise_actions.idempotency_key` tip. Function/trigger/constraint names do not
  collide.

## Alone-OK

Orthogonal to tip stack through #1877 (action-outcome padded /
supplier-confirmation idempotency padded / restaurant-memory padded /
modifier-recipe-adjustment padded / operational-issue padded /
recalculation padded / purchase-decision padded / POS location padded /
purchase-line unit/pack / normalized_item_key / supplier item unique-key /
supplier_sku / mise action trigger_type / supplier confirmation reference /
inventory actor_user_id / transfer-reason / other-reason note / padded
inventory identity / blank source_reference / source allowlists /
purchase-line consistency_flags / recorded_by / supersede-target /
credit-memo / credit-link / prediction facts). Soft additive with existing
mise-action locale/cntrl tips on the same column. Orthogonal to remaining
padded tips restaurant-task / supplier-delivery / finding-decision /
activity-event #1505–#1508. Leave alone stockout reason #1541 (needs UI #366),
receive #670/#1108–#1109, and approval pairing #1365/#1366. Do not also merge
#1504/#1387 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `miseActionPaddedIdentityKeyEvidence` suite — 8/8 passed
- related padded-identity / unpadded / miseActions suites — 118/118 passed
  (including dedicated)
- `npm test` — 1579 total / 1579 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **27**
- pgTAP plan=8 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1877** → this soft-seq PR (close #1504/#1387 when this lands; do not also
merge #1504; this already includes #1877…#1690).
