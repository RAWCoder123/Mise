# Soft-seq ready cut: Gmail OAuth failure_code padded identity

Date: 2026-12-28 22:00Z  
Alone-OK / main tip superseded: **#1476** (ready re-cut of **#1420**)  
Soft-seq ready PR branch: `cursor/mise-gmail-oauth-failure-code-padded-soft-seq-ready`  
Stacked on tip **#1893** @ `ebc5853f` (`cursor/mise-square-oauth-failure-code-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `81fff1b7` + migration rename + tip probe retarget

## Gap

`private.gmail_oauth_flows.failure_code` is nullable text bounded only by
`length(...) between 1 and 80` on current main. Leading / trailing whitespace
and whitespace-only values are accepted. Hosted
`private.gmail_safe_error_code` / `service_fail_gmail_oauth` already reject
codes that do not match `^[a-z0-9_]{1,80}$`, so the happy failure path cannot
stamp padding. Trusted direct inserts/updates, fixtures, and future writers can
still stamp padding and invent a durable OAuth failure label that no longer
exact-equals sibling failure labels used for audit replay, filtering,
reconnect classification, and operator-facing OAuth failure diagnosis
(including exact equality against `'superseded'` when reclaiming open flows).

This tip fails closed when a non-null `failure_code` retains leading/trailing
whitespace. Null remains a valid unset failure label on open and completed
flows. Length / ASCII-class / cntrl locale pins stay with their own tips
(including open #450 / #650). Require-on-failed stays with tip #1655 / #1804.
Require failed_at on failure-coded inserts stays with tip #1658 / #1797. Begin /
fail / complete RPCs are not rewritten.

## Soft-seq recon

- Cherry-pick of `81fff1b7` onto tip **#1893** applied cleanly (no conflicts).
- Migration `20261202030000` →
  `20261211400000_gmail_oauth_failure_code_padded_identity_key_evidence.sql`
  past tip Square OAuth failure_code padded `20261211390000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has Gmail OAuth failure evidence (#1804 /
  `20261210490000`), failed_at evidence (#1797 / `20261210420000`), and
  claimed_at evidence (#1795 / `20261210400000`). Different function / trigger /
  constraint names; soft additive on the happy path (trimmed codes with
  failed_at still pass all three tips).
- Soft contested tip leave-alone probes that mint whitespace-only
  `failure_code` (`'   '`) were retargeted to expect this tip's exact
  `Gmail OAuth failure code must be unpadded` message:
  - tip failure-evidence blank+failed_at probe (alphabetical BEFORE order
    places `failure_code_padded` before `failure_evidence`);
  - tip failed_at blank-without-failed_at leave-alone (padded now owns
    whitespace-only; null/omitted failure_code remains the leave-alone path).
- Tip TS suites gained soft-seq coupling asserts for the retargeted probe
  copy. Dedicated padded suite plan remains 11 from assertion call sites.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with sibling Square OAuth failure_code padded #1893 / #1475
  (different table).

## Alone-OK

Orthogonal to tip stack through #1893 (Square OAuth failure_code padded /
operational-issue related-entity padded / purchase-line raw description
unpadded / purchase-line document reference padded / POS integration
external_location_id padded / mise-action trigger_reference padded /
activity-event error_code padded / mise-action error_code padded /
supplier-email last_error_code padded / finding-decision finding_id padded /
activity-event trigger_type padded / restaurant-task padded /
supplier-delivery padded / activity-event idempotency padded /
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
failure / failed_at / claimed_at evidence / Gmail OAuth failure / failed_at /
claimed_at evidence). Soft additive with provider failure_code locale pin #450
and gmail_oauth_flows.failure_code cntrl locale pin #650. Leave alone stockout
reason #1541 (needs UI #366), receive #670/#1108–#1109, and approval pairing
#1365/#1366. Do not also merge #1476/#1420 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `gmailOauthFailureCodePaddedIdentityKeyEvidence` — 4/4 passed
- focused Gmail OAuth failure / failed_at / claimed_at + padded — 16/16 passed
- related padded-identity / failure-evidence / unpadded / blank-source suites —
  229/229 passed (including dedicated)
- `npm test` — 1657 total / 1650 pass / 0 fail / 7 cancelled
  (tip #1893 @ `ebc5853f` recorded 1653/1653/0/0; +4 dedicated tests; the
  inherited `recalculationCycles` `cancelledByParent` suite cancelled in this
  run as on tip #1892)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **34**
- pgTAP plan=11 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1893** → this soft-seq PR (close #1476/#1420 when this lands; do not also
merge #1476; this already includes #1893…#1690).
