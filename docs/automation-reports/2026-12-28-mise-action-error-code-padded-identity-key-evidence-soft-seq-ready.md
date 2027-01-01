# Soft-seq ready cut: mise action error_code padded identity key evidence

Date: 2026-12-28 14:00Z  
Alone-OK / main tip superseded: **#1513** (ready re-cut of **#1418**)  
Soft-seq ready PR branch: `cursor/mise-action-error-code-padded-soft-seq-ready`  
Stacked on tip **#1885** @ `99695889` (`cursor/mise-supplier-email-last-error-code-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `fb2875d8` → `2ef88377` + rename `8c6b86a3`

## Gap

`public.mise_actions.error_code` is nullable text with no shape CHECK on current
main. Leading / trailing whitespace and whitespace-only values are accepted.
Hosted `private.service_record_mise_action_failure` already rejects codes that
do not match `^[a-z0-9_]{1,80}$`, so the happy failure path cannot stamp
padding. Trusted direct inserts/updates, fixtures, and future writers can still
stamp padding and invent a durable failure label that no longer exact-equals
sibling failure labels used for audit replay, filtering, and operator-facing
failure classification.

This tip fails closed when a non-null `error_code` retains leading/trailing
whitespace. Null remains a valid unset failure label on non-failure rows.
Length / ASCII-class / cntrl locale pins stay with their own tips (including
open #441 / #449). Require-on-failed/unverified stays with tip failure-evidence
#1305 (already on tip as `20261210650000`). Decision / failure RPCs are not
rewritten.

## Soft-seq recon

- Cherry-pick of `fb2875d8` onto tip **#1885** was clean (domain module,
  migration, pgTAP, dedicated suite, automation report).
- Migration `20261202010000` →
  `20261211320000_mise_action_error_code_padded_identity_key_evidence.sql`
  past tip supplier-email last_error_code padded `20261211310000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has `mise_actions_failure_evidence` (`20261210650000`). That tip
  is BEFORE INSERT only and only when `status in ('failed','unverified')`. This
  suite's probes use `status='prepared'`, so failure-evidence does not fire.
  Trigger name order also places
  `mise_actions_error_code_padded_identity_key_evidence` before
  `mise_actions_failure_evidence` alphabetically, so even a failed INSERT with
  whitespace-only `error_code` would raise this tip's exact unpadded message
  first. No probe retarget was required.
- Function/trigger/constraint names do not collide with tip stack
  (idempotency_key padded #1504/#1878 and trigger_type padded #1471/#1865 are
  distinct columns).

## Alone-OK

Orthogonal to tip stack through #1885 (supplier-email last_error_code padded /
finding-decision finding_id padded / activity-event trigger_type padded /
restaurant-task padded / supplier-delivery padded / activity-event idempotency
padded / finding-decision client/idempotency padded / mise-action idempotency
padded / action-outcome padded / supplier-confirmation idempotency padded /
restaurant-memory padded / modifier-recipe-adjustment padded /
operational-issue padded / recalculation padded / purchase-decision padded /
POS location padded / purchase-line unit/pack / normalized_item_key / supplier
item unique-key / supplier_sku / mise action trigger_type / supplier
confirmation reference / inventory actor_user_id / transfer-reason /
other-reason note / padded inventory identity / blank source_reference /
source allowlists / purchase-line consistency_flags / recorded_by /
supersede-target / credit-memo / credit-link / prediction facts /
supplier-email failure-evidence / mise_actions failure-evidence). Soft additive
with mise_actions.error_code COLLATE C pins #441 / #449 and with
require-on-failed tip #1305 already on tip. Leave alone stockout reason #1541
(needs UI #366), receive #670/#1108–#1109, and approval pairing #1365/#1366. Do
not also merge #1513/#1418 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `miseActionErrorCodePaddedIdentityKeyEvidence` — 4/4 passed
- related padded-identity / failure-evidence / identity suites — 160/160 passed
  (including dedicated)
- `npm test` — 1624 total / 1624 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **32**
- pgTAP plan=11 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1885** → this soft-seq PR (close #1513/#1418 when this lands; do not also
merge #1513; this already includes #1885…#1690).
