# Soft-seq ready cut: activity-event trigger_type padded identity key evidence

Date: 2026-12-28 11:00Z  
Alone-OK / main tip superseded: **#1510** (ready re-cut of draft **#1423**)  
Soft-seq ready PR branch: `cursor/mise-activity-trigger-type-padded-soft-seq-ready`  
Stacked on tip **#1882** @ `85bd061a` (`cursor/mise-restaurant-task-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `04ff257e` → `0577d070` + rename `75a08a29`

## Gap

`public.activity_events.trigger_type` is NOT NULL text bounded only by
`length(trim(...)) between 1 and 120` on current main. Leading / trailing
whitespace around an otherwise valid trigger type is accepted. Hosted
`private.append_activity_event` (via `public.service_append_activity_event`)
stamps `left(trim(p_trigger_type), 120)` so the happy path stores a trimmed
correlational trigger class. Trusted direct inserts, fixtures, and future
writers can still stamp padding and invent a durable trigger identity that no
longer exact-equals sibling `mise_actions.trigger_type` / operating-plan
correlation used for audit replay and filtering.

This tip fails closed when `trigger_type` retains leading/trailing whitespace.
Blank / short-after-trim values remain owned by the existing length CHECK.
Length / ASCII / cntrl locale pins stay with their own tips. Append RPCs are
not rewritten. `activity_events` remains append-only; this tip is BEFORE INSERT
only.

## Soft-seq recon

- Cherry-pick of `04ff257e` onto tip **#1882** was clean (domain module,
  migration, pgTAP, dedicated suite, automation report).
- Migration `20261202060000` →
  `20261211290000_activity_event_trigger_type_padded_identity_key_evidence.sql`
  past tip restaurant-task padded `20261211280000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has activity-event idempotency_key padded evidence
  (`20261211260000`); this cut is the orthogonal `trigger_type` column tip.
  Function/trigger/constraint names do not collide.

## Alone-OK

Orthogonal to tip stack through #1882 (restaurant-task padded /
supplier-delivery padded / activity-event idempotency padded /
finding-decision padded / mise-action padded / action-outcome padded /
supplier-confirmation idempotency padded / restaurant-memory padded /
modifier-recipe-adjustment padded / operational-issue padded / recalculation
padded / purchase-decision padded / POS location padded / purchase-line
unit/pack / normalized_item_key / supplier item unique-key / supplier_sku /
mise action trigger_type / supplier confirmation reference / inventory
actor_user_id / transfer-reason / other-reason note / padded inventory identity
/ blank source_reference / source allowlists / purchase-line consistency_flags /
recorded_by / supersede-target / credit-memo / credit-link / prediction facts).
Soft additive with activity_events.trigger_type cntrl locale pin #568 and
ASCII-C pin #1201, and with activity-event idempotency padded #1506/#1880.
Leave alone stockout reason #1541 (needs UI #366), receive #670/#1108–#1109,
and approval pairing #1365/#1366. Do not also merge #1510/#1423 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `activityEventTriggerTypePaddedIdentityKeyEvidence` — 4/4 passed
- related activity / padded-identity / trigger / identity suites — 164/164
  passed (including dedicated)
- `npm test` — 1612 total / 1612 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **28**
- pgTAP plan=11 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1882** → this soft-seq PR (close #1510/#1423 when this lands; do not also
merge #1510; this already includes #1882…#1690).
