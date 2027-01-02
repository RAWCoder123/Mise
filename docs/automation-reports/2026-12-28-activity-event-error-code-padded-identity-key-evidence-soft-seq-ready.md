# Soft-seq ready cut: activity event error_code padded identity key evidence

Date: 2026-12-28 15:00Z  
Alone-OK / main tip superseded: **#1514** (ready re-cut of **#1417**)  
Soft-seq ready PR branch: `cursor/mise-activity-error-code-padded-soft-seq-ready`  
Stacked on tip **#1886** @ `7fbfb2e7` (`cursor/mise-action-error-code-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `d43e25b4` → `54af6bf3` + rename `741974ab`

## Gap

`public.activity_events.error_code` is nullable text with no shape CHECK on
current main. Leading / trailing whitespace and whitespace-only values are
accepted. Hosted `private.append_activity_event` (via
`public.service_append_activity_event`) stamps
`nullif(left(trim(p_error_code), 80), '')` so the happy path stores a trimmed
failure label. Trusted direct inserts, fixtures, and future writers can still
stamp padding and invent a durable failure label that no longer exact-equals
sibling failure labels used for audit replay, filtering, and operator-facing
failure classification.

This tip fails closed when a non-null `error_code` retains leading/trailing
whitespace. Null remains a valid unset failure label. Length / ASCII-class /
cntrl locale pins stay with their own tips (including open #575).
Idempotency-key padding stays with tip #1880. Trigger-type padding stays with
tip #1883. Append RPCs are not rewritten. `activity_events` remains append-only;
this tip is BEFORE INSERT only.

## Soft-seq recon

- Cherry-pick of `d43e25b4` onto tip **#1886** was clean (domain module,
  migration, pgTAP, dedicated suite, automation report).
- Migration `20261202000000` →
  `20261211330000_activity_event_error_code_padded_identity_key_evidence.sql`
  past tip mise-action error_code padded `20261211320000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip has no activity_events failure-evidence tip that would clash with
  `status='failed'` probes. Soft additive with tip activity idempotency padded
  (#1880 / `20261211260000`) and trigger_type padded (#1883 /
  `20261211290000`). No probe retarget was required.
- Function/trigger/constraint names do not collide with tip stack.

## Alone-OK

Orthogonal to tip stack through #1886 (mise-action error_code padded /
supplier-email last_error_code padded / finding-decision finding_id padded /
activity-event trigger_type padded / restaurant-task padded /
supplier-delivery padded / activity-event idempotency padded /
finding-decision client/idempotency padded / mise-action idempotency padded /
action-outcome padded / supplier-confirmation idempotency padded /
restaurant-memory padded / modifier-recipe-adjustment padded /
operational-issue padded / recalculation padded / purchase-decision padded /
POS location padded / purchase-line unit/pack / normalized_item_key / supplier
item unique-key / supplier_sku / mise action trigger_type / supplier
confirmation reference / inventory actor_user_id / transfer-reason /
other-reason note / padded inventory identity / blank source_reference /
source allowlists / purchase-line consistency_flags / recorded_by /
supersede-target / credit-memo / credit-link / prediction facts /
supplier-email failure-evidence / mise_actions failure-evidence). Soft additive
with activity_events.error_code cntrl locale pin #575. Leave alone stockout
reason #1541 (needs UI #366), receive #670/#1108–#1109, and approval pairing
#1365/#1366. Do not also merge #1514/#1417 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `activityEventErrorCodePaddedIdentityKeyEvidence` — 4/4 passed
- related padded-identity / failure-evidence suites — 164/164 passed
  (including dedicated)
- `npm test` — 1628 total / 1628 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **32**
- pgTAP plan=11 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1886** → this soft-seq PR (close #1514/#1417 when this lands; do not also
merge #1514; this already includes #1886…#1690).
