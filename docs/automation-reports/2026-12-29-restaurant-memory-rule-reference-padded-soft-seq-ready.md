# Soft-seq ready cut: restaurant memory rule_reference padded identity

Date: 2026-12-29 02:00Z  
Alone-OK / main tip superseded: **#1480** (ready re-cut of **#1413**)  
Soft-seq ready PR branch: `cursor/mise-restaurant-memory-rule-reference-padded-soft-seq-ready`  
Stacked on tip **#1897** @ `03344416` (`cursor/mise-activity-related-entity-id-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `40e29cbe` + migration rename

## Gap

`public.restaurant_memories.rule_reference` is nullable text with no shape CHECK
on current main. Leading / trailing whitespace and whitespace-only values are
accepted. The column is reserved single-line system correlation text linking a
restaurant memory to an autonomy rule (or equivalent rule identity). Trusted
direct inserts/updates, fixtures, and future writers can still stamp padding and
invent a durable memory-to-rule correlation identity that no longer exact-equals
sibling `restaurant_autonomy_rules` / operating-plan rule references used for
replay.

Open tip #607 adds `length(trim) 1..240` + cntrl COLLATE "C", which still
accepts padded non-empty values. Soft-null actor/time and dedupe_key padded
identity (#1875 / #1390) stay with their own tips. This tip fails closed when a
non-null `rule_reference` retains leading/trailing whitespace. Null remains a
valid unset rule correlation. Memory writers / correction RPCs are not rewritten.

## Soft-seq recon

- Cherry-pick of `40e29cbe` onto tip **#1897** applied cleanly (no conflicts).
- Migration `20261201210000` →
  `20261211440000_restaurant_memory_rule_reference_padded_identity_key_evidence.sql`
  past tip activity related_entity_id padded `20261211430000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has restaurant_memories dedupe_key padded (#1875 /
  `20261211210000`), decision-time (#1837 / `20261210820000`), and
  decision-actor (#1838 / `20261210830000`). Different columns / trigger /
  constraint names; soft additive on the happy path (trimmed or null
  `rule_reference` with trimmed `dedupe_key` and `active` status still pass).
- Dedicated fixtures use status=`active` (no corrected_by/corrected_at required)
  and stamp trimmed `dedupe_key`, so tip decision and dedupe_key tips cannot
  shadow the exact rule_reference error.
- Tip restaurant_memory suites do not INSERT padded `rule_reference`
  leave-alones; no retarget required.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with restaurant_memories.rule_reference cntrl locale pin #607.

## Alone-OK

Orthogonal to tip stack through #1897 (activity related_entity_id padded /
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
other-reason note / padded inventory identity / blank source_reference /
source allowlists / purchase-line consistency_flags / recorded_by /
supersede-target / credit-memo / credit-link / prediction facts /
supplier-email failure-evidence / mise_actions failure-evidence / Square OAuth
failure / failed_at / claimed_at evidence / Gmail OAuth failure / failed_at /
claimed_at evidence). Soft additive with rule_reference cntrl locale pin #607.
Leave alone stockout reason #1541 (needs UI #366), receive #670/#1108–#1109,
and approval pairing #1365/#1366. Do not also merge #1480/#1413 when this lands.

## Verification

- `npm run typecheck` — passed
- dedicated `restaurantMemoryRuleReferencePaddedIdentityKeyEvidence` — 4/4 passed
- related padded-identity / failure-evidence / unpadded / blank-source suites —
  221/221 passed (including dedicated)
- `npm test` — 1673 total / 1666 pass / 0 fail / 7 cancelled
  (tip #1897 @ `03344416` recorded 1669/1662/0/7; +4 dedicated; 7 cancelled
  match inherited recalculationCycles pattern; a re-run observed 1673/1673/0/0)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **32**
- pgTAP plan=11 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1897** → this soft-seq PR (close #1480/#1413 when this lands; do not also
merge #1480; this already includes #1897…#1690).
