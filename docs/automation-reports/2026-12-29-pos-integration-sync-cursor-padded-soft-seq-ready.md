# Soft-seq ready cut: POS integration sync_cursor padded identity

Date: 2026-12-29 05:00Z  
Alone-OK / main tip superseded: **#1483** (ready re-cut of **#1408**)  
Soft-seq ready PR branch: `cursor/mise-pos-integration-sync-cursor-padded-soft-seq-ready`  
Stacked on tip **#1900** @ `f7e4d873` (`cursor/mise-action-rollback-reference-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `0a5b9c03` + migration rename

## Gap

`public.pos_integrations.sync_cursor` is nullable text with no shape CHECK on
current main. Leading / trailing whitespace and whitespace-only values are
accepted. Hosted Square sync writers stamp
`nullif(left(coalesce(p_sync_cursor, ''), 500), '')` without btrim, so a padded
provider cursor can be stored as a durable resume token that no longer
exact-equals the provider's trimmed cursor on the next sync. Edge
`sync-pos-sales` / `square-webhooks` currently forward null and do not rewrite
the cursor. Trusted direct service_role inserts/updates, fixtures, and future
writers can still stamp padding and invent a resume token that diverges from
the provider cursor used for exact-equality sync continuation.

This tip fails closed at the database boundary for every insert and update path
when a non-null `sync_cursor` retains leading/trailing whitespace. Null remains
a valid not-yet-synced / disconnect-cleared state. Length truncation stays with
the hosted writers; ASCII-class / locale pins stay with open tip #476. Sync RPCs
and Edge writers are not rewritten.

## Soft-seq recon

- Cherry-pick of `0a5b9c03` onto tip **#1900** applied cleanly (no conflicts).
- Migration `20261201160000` →
  `20261211470000_pos_integration_sync_cursor_padded_identity_key_evidence.sql`
  past tip mise action rollback_reference padded `20261211460000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has POS integration `external_location_id` padded (#1889 /
  `20261211350000`). Different column / trigger / constraint names; soft
  additive on the happy path (trimmed or null `sync_cursor` with tip-compliant
  sibling columns still pass). Tip external_location_id probes omit
  `sync_cursor` (defaults null) — no leave-alone retarget.
- Tip fixture/demo paths that touch `pos_integrations` stamp `sync_cursor: null`
  — no leave-alone retarget.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with sync_cursor writer locale pin #476.

## Alone-OK

Orthogonal to tip stack through #1900 (mise action rollback_reference padded /
activity trigger_reference padded / restaurant memory rule_reference padded /
activity related_entity_id padded / activity sequence_id padded / activity
related_entity_type padded / Gmail OAuth failure_code padded / Square OAuth
failure_code padded / operational-issue related-entity padded / purchase-line
raw description unpadded / purchase-line document reference padded / POS
integration external_location_id padded / mise-action trigger_reference padded /
activity-event error_code padded / mise-action error_code padded /
supplier-email last_error_code padded / finding-decision finding_id padded /
activity-event trigger_type padded / restaurant-task padded / supplier-delivery
padded / activity-event idempotency padded / finding-decision
client/idempotency padded / mise-action idempotency padded / action-outcome
padded / supplier-confirmation idempotency padded / restaurant-memory
dedupe_key padded / modifier-recipe-adjustment padded / operational-issue
dedupe_key padded / recalculation padded / purchase-decision padded / POS
location padded / purchase-line unit/pack / normalized_item_key / supplier item
unique-key / supplier_sku / mise action trigger_type / supplier confirmation
reference / inventory actor_user_id / transfer-reason / other-reason note /
padded inventory identity / blank source_reference / source allowlists /
purchase-line consistency_flags / recorded_by / supersede-target / credit-memo /
credit-link / prediction facts / supplier-email failure-evidence / mise_actions
failure-evidence / Square OAuth failure / failed_at / claimed_at evidence /
Gmail OAuth failure / failed_at / claimed_at evidence). Soft additive with
sync_cursor writer locale pin #476 and tip POS integration external_location_id
padded #1889. Leave alone stockout reason #1541 (needs UI #366), receive
#670/#1108–#1109, and approval pairing #1365/#1366. Do not also merge
#1483/#1408 when this lands.

## Verification

- Assertion call sites from source: TS `assert.*` dedicated suite **32**;
  pgTAP plan=**11** (matches assertion call sites)
- `npm run typecheck` — passed
- dedicated `posIntegrationSyncCursorPaddedIdentityKeyEvidence` — 4/4
- related padded/failure/unpadded/blank/identity suites — 233/233
- `npm test` — 1685 total / 1685 pass / 0 fail / 0 cancelled
  (tip #1900 recorded 1681/1674/0/7; +4 dedicated; 7 cancelled
  recalculationCycles pattern did not reproduce in this environment)
- `security:static` / `security:backend` / `design:static` — passed
