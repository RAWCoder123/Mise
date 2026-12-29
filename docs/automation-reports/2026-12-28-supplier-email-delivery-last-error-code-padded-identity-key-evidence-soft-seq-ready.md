# Soft-seq ready cut: supplier email delivery last_error_code padded identity key evidence

Date: 2026-12-28 13:00Z  
Alone-OK / main tip superseded: **#1512** (ready re-cut of **#1419**)  
Soft-seq ready PR branch: `cursor/mise-supplier-email-last-error-code-padded-soft-seq-ready`  
Stacked on tip **#1884** @ `08f11620` (`cursor/mise-finding-decision-finding-id-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `0567363e` → `734df705` + rename `5ac89df7` + tip-compatible whitespace probe `5dc3ae60`

## Gap

`private.supplier_email_deliveries.last_error_code` is nullable text bounded
only by `length(...) between 1 and 80` on current main. Leading / trailing
whitespace and whitespace-only values are accepted. Hosted
`private.gmail_safe_error_code` / `service_fail_supplier_email_send` already
reject codes that do not match `^[a-z0-9_]{1,80}$`, so the happy failure path
cannot stamp padding. Trusted direct inserts/updates, fixtures, and future
writers can still stamp padding and invent a durable failure label that no
longer exact-equals sibling failure labels used for audit replay, filtering,
and operator-facing failure classification (including coalesce into
`mise_actions.error_code`).

This tip fails closed when a non-null `last_error_code` retains leading/trailing
whitespace. Null remains a valid unset failure label on sending/sent rows.
Length / ASCII-class / cntrl locale pins stay with their own tips (including
open #649). Require-on-failed/unknown stays with tip failure-evidence #1652
(already on tip). Provider-message and rfc-message padded identity tips stay
with #1400 / #1401. Fail / claim / complete RPCs are not rewritten.

## Soft-seq recon

- Cherry-pick of `0567363e` onto tip **#1884** was clean (domain module,
  migration, pgTAP, dedicated suite, automation report).
- Migration `20261202020000` →
  `20261211310000_supplier_email_delivery_last_error_code_padded_identity_key_evidence.sql`
  past tip finding-decision finding_id padded `20261211300000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has `supplier_email_delivery_failure_evidence` (`20261210600000`,
  soft-seq of #1652 / #1323). That tip's BEFORE INSERT trigger name sorts
  before this padded tip, so a failed/unknown INSERT with whitespace-only
  `last_error_code` would raise the failure-evidence message first. Soft-seq
  probe updated to insert whitespace-only on `status=sending` so this suite
  still proves the padded-identity guard with the exact unpadded message.
- Function/trigger/constraint names do not collide with tip stack.

## Alone-OK

Orthogonal to tip stack through #1884 (finding-decision finding_id padded /
activity-event trigger_type padded / restaurant-task padded /
supplier-delivery padded / activity-event idempotency padded /
finding-decision client/idempotency padded / mise-action padded /
action-outcome padded / supplier-confirmation idempotency padded /
restaurant-memory padded / modifier-recipe-adjustment padded /
operational-issue padded / recalculation padded / purchase-decision padded /
POS location padded / purchase-line unit/pack / normalized_item_key / supplier
item unique-key / supplier_sku / mise action trigger_type / supplier
confirmation reference / inventory actor_user_id / transfer-reason /
other-reason note / padded inventory identity / blank source_reference /
source allowlists / purchase-line consistency_flags / recorded_by /
supersede-target / credit-memo / credit-link / prediction facts /
supplier-email failure-evidence). Soft additive with last_error_code cntrl
locale pin #649 and with require-on-failed tip #1652/#1323 already on tip.
Leave alone stockout reason #1541 (needs UI #366), receive #670/#1108–#1109,
and approval pairing #1365/#1366. Do not also merge #1512/#1419 when this
lands.

## Verification

- `npm run typecheck` — passed
- dedicated `supplierEmailDeliveryLastErrorCodePaddedIdentityKeyEvidence` — 4/4 passed
- related padded-identity / supplier-email / failure-evidence / identity suites —
  156/156 passed (including dedicated)
- `npm test` — 1620 total / 1613 pass / 0 fail / 7 cancelled
  (pre-existing `recalculationCycles` `withTimeout` cancelledByParent / #1183)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **33**
- pgTAP plan=11 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1884** → this soft-seq PR (close #1512/#1419 when this lands; do not also
merge #1512; this already includes #1884…#1690).
