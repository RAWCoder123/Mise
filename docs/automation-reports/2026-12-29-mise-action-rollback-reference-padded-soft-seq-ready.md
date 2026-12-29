# Soft-seq ready cut: mise action rollback_reference padded identity

Date: 2026-12-29 04:00Z  
Alone-OK / main tip superseded: **#1482** (ready re-cut of **#1411**)  
Soft-seq ready PR branch: `cursor/mise-action-rollback-reference-padded-soft-seq-ready`  
Stacked on tip **#1899** @ `b870168c` (`cursor/mise-activity-trigger-reference-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `5c3ab7fc` + migration rename

## Gap

`public.mise_actions.rollback_reference` is nullable text with no shape CHECK on
current main. Leading / trailing whitespace and whitespace-only values are
accepted. Domain `markReversed` stamps `rollbackReference.trim()` so the happy
path stores a trimmed rollback identity. Trusted direct inserts/updates,
fixtures, and future writers can still stamp padding and invent a durable
rollback identity that no longer exact-equals the reversal evidence /
correlational rollback reference used for audit replay.

This tip fails closed at the database boundary for every insert and update path
when a non-null `rollback_reference` retains leading/trailing whitespace. Null
remains a valid unset rollback identity. Length / ASCII / cntrl locale pins stay
with their own tips (including open #578). Reversed-without-evidence stays with
#1306. Decision / failure RPCs are not rewritten.

## Soft-seq recon

- Cherry-pick of `5c3ab7fc` onto tip **#1899** applied cleanly (no conflicts).
- Migration `20261201190000` →
  `20261211460000_mise_action_rollback_reference_padded_identity_key_evidence.sql`
  past tip activity event trigger_reference padded `20261211450000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has mise_actions idempotency_key padded (#1878), trigger_type
  padded (#1865), error_code padded (#1886 / `20261211320000`), and
  trigger_reference padded (#1888 / `20261211340000`). Different columns /
  trigger / constraint names; soft additive on the happy path (trimmed or null
  `rollback_reference` with tip-compliant sibling columns still pass).
- Tip also has mise_actions rollback evidence (#1306 /
  `20261210640000`) — orthogonal blank/missing vs padded shape; tip probes use
  null, blank `''`, or trimmed rollback_reference — no leave-alone retarget.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with rollback_reference cntrl locale pin #578 and rollback
  evidence #1306.

## Alone-OK

Orthogonal to tip stack through #1899 (activity trigger_reference padded /
restaurant memory rule_reference padded / activity related_entity_id padded /
activity sequence_id padded / activity related_entity_type padded / Gmail OAuth
failure_code padded / Square OAuth failure_code padded / operational-issue
related-entity padded / purchase-line raw description unpadded / purchase-line
document reference padded / POS integration external_location_id padded /
mise-action trigger_reference padded / activity-event error_code padded /
mise-action error_code padded / supplier-email last_error_code padded /
finding-decision finding_id padded / activity-event trigger_type padded /
restaurant-task padded / supplier-delivery padded / activity-event idempotency
padded / finding-decision client/idempotency padded / mise-action idempotency
padded / action-outcome padded / supplier-confirmation idempotency padded /
restaurant-memory dedupe_key padded / modifier-recipe-adjustment padded /
operational-issue dedupe_key padded / recalculation padded / purchase-decision
padded / POS location padded / purchase-line unit/pack / normalized_item_key /
supplier item unique-key / supplier_sku / mise action trigger_type / supplier
confirmation reference / inventory actor_user_id / transfer-reason /
other-reason note / padded inventory identity / blank source_reference / source
allowlists / purchase-line consistency_flags / recorded_by / supersede-target /
credit-memo / credit-link / prediction facts / supplier-email failure-evidence /
mise_actions failure-evidence / Square OAuth failure / failed_at / claimed_at
evidence / Gmail OAuth failure / failed_at / claimed_at evidence). Soft
additive with rollback_reference cntrl locale pin #578 and rollback evidence
#1306. Leave alone stockout reason #1541 (needs UI #366), receive
#670/#1108–#1109, and approval pairing #1365/#1366. Do not also merge
#1482/#1411 when this lands.

## Verification

- Assertion call sites from source: TS `assert.*` dedicated suite **32**;
  pgTAP plan=**11** (matches assertion call sites)
- `npm run typecheck` — passed
- dedicated `miseActionRollbackReferencePaddedIdentityKeyEvidence` — 4/4
- related padded/failure/unpadded/blank/identity suites — 236/236
- `npm test` — 1681 total / 1674 pass / 0 fail / 7 cancelled
  (tip #1899 was 1677/1670/0/7; +4 dedicated; 7 cancelled match inherited
  recalculationCycles pattern)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge notes

Suggested order: … → **#1899** → this PR. Close #1482/#1411 when this merges;
**do not also merge #1482**. This already includes #1899…#1690.
