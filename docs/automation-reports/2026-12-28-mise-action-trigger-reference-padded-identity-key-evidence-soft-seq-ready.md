# Soft-seq ready cut: mise action trigger_reference padded identity key evidence

Date: 2026-12-28 16:00Z  
Alone-OK / main tip superseded: **#1515** (ready re-cut of **#1410**)  
Soft-seq ready PR branch: `cursor/mise-action-trigger-reference-padded-soft-seq-ready`  
Stacked on tip **#1887** @ `a0d2a420` (`cursor/mise-activity-error-code-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `eed73b4f` + migration rename past tip

## Gap

`public.mise_actions.trigger_reference` is nullable text with no shape CHECK on
current main. Leading / trailing whitespace and whitespace-only values are
accepted. Hosted writers stamp
`nullif(left(trim(p_trigger_reference), 240), '')` so the happy path stores a
trimmed correlational trigger identity (or null when unset / blank). Trusted
direct inserts/updates, fixtures, and future writers can still stamp padding and
invent a durable trigger identity that no longer exact-equals the provider
event / sibling activity `trigger_reference` used for correlation and audit
replay.

This tip fails closed when a non-null `trigger_reference` retains
leading/trailing whitespace. Null remains a valid unset trigger identity.
Length / ASCII-class / cntrl locale pins stay with their own tips (including
open #576). Idempotency-key padding stays with tip #1878. Trigger-type padding
stays with tip #1865. Error-code padding stays with tip #1886. Decision /
failure RPCs are not rewritten.

## Soft-seq recon

- Cherry-pick of `eed73b4f` onto tip **#1887** was clean (domain module,
  migration, pgTAP, dedicated suite, automation report).
- Migration `20261201180000` →
  `20261211340000_mise_action_trigger_reference_padded_identity_key_evidence.sql`
  past tip activity-event error_code padded `20261211330000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip has mise_actions failure-evidence (#1305 / `20261210650000`) and
  error_code padded (#1886 / `20261211320000`); this tip's probes use
  `status='prepared'` and only assert `trigger_reference` shape, so there is
  no failure-evidence clash. Soft additive with tip mise-action idempotency
  padded (#1878 / `20261211240000`) and trigger_type padded (#1865 /
  `20261211110000`). No probe retarget was required.
- Function/trigger/constraint names do not collide with tip stack.

## Alone-OK

Orthogonal to tip stack through #1887 (activity-event error_code padded /
mise-action error_code padded / supplier-email last_error_code padded /
finding-decision finding_id padded / activity-event trigger_type padded /
restaurant-task padded / supplier-delivery padded / activity-event
idempotency padded / finding-decision client/idempotency padded / mise-action
idempotency padded / action-outcome padded / supplier-confirmation
idempotency padded / restaurant-memory padded / modifier-recipe-adjustment
padded / operational-issue padded / recalculation padded / purchase-decision
padded / POS location padded / purchase-line unit/pack / normalized_item_key /
supplier item unique-key / supplier_sku / mise action trigger_type / supplier
confirmation reference / inventory actor_user_id / transfer-reason /
other-reason note / padded inventory identity / blank source_reference /
source allowlists / purchase-line consistency_flags / recorded_by /
supersede-target / credit-memo / credit-link / prediction facts /
supplier-email failure-evidence / mise_actions failure-evidence). Soft
additive with trigger_reference cntrl locale pin #576. Soft additive with
activity trigger_reference #1481 and mise action rollback_reference #1482
(different columns / tables). Leave alone stockout reason #1541 (needs UI
#366), receive #670/#1108–#1109, and approval pairing #1365/#1366. Do not also
merge #1515/#1410 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `miseActionTriggerReferencePaddedIdentityKeyEvidence` — 4/4 passed
- related padded-identity / failure-evidence suites — 177/177 passed
  (including dedicated)
- `npm test` — 1632 total / 1632 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **32**
- pgTAP plan=11 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1887** → this soft-seq PR (close #1515/#1410 when this lands; do not also
merge #1515; this already includes #1887…#1690).
