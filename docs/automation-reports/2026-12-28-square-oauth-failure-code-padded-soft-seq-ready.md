# Soft-seq ready cut: Square OAuth failure_code padded identity

Date: 2026-12-28 21:00Z  
Alone-OK / main tip superseded: **#1475** (ready re-cut of **#1421**)  
Soft-seq ready PR branch: `cursor/mise-square-oauth-failure-code-padded-soft-seq-ready`  
Stacked on tip **#1892** @ `9fe19f93` (`cursor/mise-operational-issue-related-entity-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `ec1da979` + migration rename + tip probe retarget

## Gap

`private.square_oauth_flows.failure_code` is nullable text bounded only by
`length(...) between 1 and 80` on current main. Leading / trailing whitespace
and whitespace-only values are accepted. Hosted
`private.gmail_safe_error_code` / `service_fail_square_oauth` already reject
codes that do not match `^[a-z0-9_]{1,80}$`, so the happy failure path cannot
stamp padding. Trusted direct inserts/updates, fixtures, and future writers can
still stamp padding and invent a durable OAuth failure label that no longer
exact-equals sibling failure labels used for audit replay, filtering,
reconnect classification, and operator-facing OAuth failure diagnosis
(including exact equality against `'superseded'` when reclaiming open flows).

This tip fails closed when a non-null `failure_code` retains leading/trailing
whitespace. Null remains a valid unset failure label on open and completed
flows. Length / ASCII-class / cntrl locale pins stay with their own tips
(including open #450 / #651). Require-on-failed stays with tip #1654 / #1803.
Require failed_at on failure-coded inserts stays with tip #1659 / #1798. Begin /
fail / complete RPCs are not rewritten.

## Soft-seq recon

- Cherry-pick of `ec1da979` onto tip **#1892** applied cleanly (no conflicts).
- Migration `20261202040000` →
  `20261211390000_square_oauth_failure_code_padded_identity_key_evidence.sql`
  past tip operational-issue related-entity padded `20261211380000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has Square OAuth failure evidence (#1803 /
  `20261210480000`), failed_at evidence (#1798 / `20261210430000`), and
  claimed_at evidence (#1796 / `20261210410000`). Different function / trigger /
  constraint names; soft additive on the happy path (trimmed codes with
  failed_at still pass all three tips).
- Soft contested tip leave-alone probes that mint whitespace-only
  `failure_code` (`'   '`) were retargeted to expect this tip's exact
  `Square OAuth failure code must be unpadded` message:
  - tip failure-evidence blank+failed_at probe (alphabetical BEFORE order
    places `failure_code_padded` before `failure_evidence`);
  - tip failed_at blank-without-failed_at leave-alone (padded now owns
    whitespace-only; null/omitted failure_code remains the leave-alone path).
- Tip TS suites gained soft-seq coupling asserts for the retargeted probe
  copy. Dedicated padded suite plan remains 11 from assertion call sites.
- Function/trigger/constraint names do not collide with tip stack.

## Alone-OK

Orthogonal to tip stack through #1892 (operational-issue related-entity padded
/ purchase-line raw description unpadded / purchase-line document reference
padded / POS integration external_location_id padded / mise-action
trigger_reference padded / activity-event error_code padded / mise-action
error_code padded / supplier-email last_error_code padded / finding-decision
finding_id padded / activity-event trigger_type padded / restaurant-task padded
/ supplier-delivery padded / activity-event idempotency padded /
finding-decision client/idempotency padded / mise-action idempotency padded /
action-outcome padded / supplier-confirmation idempotency padded /
restaurant-memory padded / modifier-recipe-adjustment padded /
operational-issue dedupe_key padded / recalculation padded / purchase-decision
padded / POS location padded / purchase-line unit/pack / normalized_item_key /
supplier item unique-key / supplier_sku / mise action trigger_type / supplier
confirmation reference / inventory actor_user_id / transfer-reason /
other-reason note / padded inventory identity / blank source_reference /
source allowlists / purchase-line consistency_flags / recorded_by /
supersede-target / credit-memo / credit-link / prediction facts /
supplier-email failure-evidence / mise_actions failure-evidence / Square OAuth
failure / failed_at / claimed_at evidence). Soft additive with provider
failure_code locale pin #450 and square_oauth_flows.failure_code cntrl locale
pin #651. Soft additive with sibling Gmail OAuth failure_code padded #1476
(different table). Leave alone stockout reason #1541 (needs UI #366), receive
#670/#1108–#1109, and approval pairing #1365/#1366. Do not also merge
#1475/#1421 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `squareOauthFailureCodePaddedIdentityKeyEvidence` — 4/4 passed
- focused Square OAuth failure / failed_at / claimed_at + padded — 16/16 passed
- related padded-identity / failure-evidence / unpadded / blank-source suites —
  201/201 passed (including dedicated)
- `npm test` — 1653 total / 1653 pass / 0 fail / 0 cancelled
  (tip #1892 @ `9fe19f93` recorded 1649/1642/0/7 with pre-existing
  `recalculationCycles` `cancelledByParent`; this tip adds exactly +4 pass and
  the cancelled suite did not cancel in this run)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **34**
- pgTAP plan=11 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1892** → this soft-seq PR (close #1475/#1421 when this lands; do not also
merge #1475; this already includes #1892…#1690).
