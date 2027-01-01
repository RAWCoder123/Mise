# Soft-seq ready cut: activity-event padded identity key evidence

Date: 2026-12-28 08:00Z  
Alone-OK / main tip superseded: **#1506** (ready re-cut of draft **#1386**)  
Soft-seq ready PR branch: `cursor/mise-activity-event-padded-soft-seq-ready`  
Stacked on tip **#1879** @ `8e7f1520` (`cursor/mise-finding-decision-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `19e0938c` → `4b5a675f` + rename `f4622ffd`

## Gap

`public.activity_events.idempotency_key` is NOT NULL with a
`length(trim(...))` CHECK on current main. Hosted
`private.append_activity_event` (via `public.service_append_activity_event`)
already trims the identity key before insert, but every other insert path
(service_role direct inserts, future writers) can still stamp
leading/trailing whitespace onto that column.

Padded non-empty values pass the length CHECK, so the unique index on
`(restaurant_id, idempotency_key)` invents a parallel identity beside the
trimmed RPC row. Replay then conflicts with the hosted trim store.

This tip fails closed when the identity key retains leading/trailing
whitespace. Blank and whitespace-only values remain owned by the existing
length CHECK. Length bounds stay with their own tips.
`private.append_activity_event` / `public.service_append_activity_event` are
not rewritten.

## Soft-seq recon

- Cherry-pick of `19e0938c` onto tip **#1879** was clean (domain module,
  migration, pgTAP, dedicated suite, automation report, plus
  `activityIdempotencyKey` call-site stamps in `activityEvents.ts`).
- Migration `20261130170000` →
  `20261211260000_activity_event_padded_identity_key_evidence.sql`
  past tip finding-decision padded `20261211250000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has finding-decision / mise-action / action-outcome /
  supplier-confirmation / restaurant-memory / modifier-recipe-adjustment /
  operational-issue / recalculation / purchase-decision / POS location /
  purchase-line / supplier item / inventory padded evidence on other tables
  or columns; this cut is the orthogonal `activity_events.idempotency_key`
  tip. Function/trigger/constraint names do not collide.

## Alone-OK

Orthogonal to tip stack through #1879 (finding-decision padded / mise-action
padded / action-outcome padded / supplier-confirmation idempotency padded /
restaurant-memory padded / modifier-recipe-adjustment padded /
operational-issue padded / recalculation padded / purchase-decision padded /
POS location padded / purchase-line unit/pack / normalized_item_key /
supplier item unique-key / supplier_sku / mise action trigger_type /
supplier confirmation reference / inventory actor_user_id / transfer-reason /
other-reason note / padded inventory identity / blank source_reference /
source allowlists / purchase-line consistency_flags / recorded_by /
supersede-target / credit-memo / credit-link / prediction facts). Soft
additive with existing activity-event locale/cntrl tips on the same column.
Orthogonal to remaining padded tips supplier-delivery / restaurant-task
#1507–#1508. Leave alone stockout reason #1541 (needs UI #366), receive
#670/#1108–#1109, and approval pairing #1365/#1366. Do not also merge
#1506/#1386 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `activityEventPaddedIdentityKeyEvidence` suite — 7/7 passed
- related padded-identity / unpadded / activityEvents / finding / miseActions
  suites — 138/138 passed (including dedicated)
- `npm test` — 1593 total / 1586 pass / 0 fail / 7 cancelled (pre-existing
  withTimeout / recalculationCycles #1183)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **26**
- pgTAP plan=8 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1879** → this soft-seq PR (close #1506/#1386 when this lands; do not also
merge #1506; this already includes #1879…#1690).
