# Soft-seq ready cut: outreach event provider_message_id padded identity

Date: 2026-12-29 07:00Z  
Alone-OK / main tip superseded: **#1485** (ready re-cut of **#1406**)  
Soft-seq ready PR branch: `cursor/mise-outreach-event-provider-message-padded-soft-seq-ready`  
Stacked on tip **#1902** @ `0a55419b` (`cursor/mise-gmail-provider-subject-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `a87c9f13` + migration rename

## Gap

`public.outreach_events.provider_message_id` is nullable text with no trim
CHECK on current main. Leading/trailing whitespace and whitespace-only values
are accepted on every explicit insert/update path. The column is not unique on
`outreach_events` (weaker than a unique twin invent), but padded values break
exact-equality correlation with `public.outreach_messages.provider_message_id`
and audit continuity for the Resend message identity on each webhook event row.
Hosted outreach-webhook persists `readProviderMessageId(data)` without btrim.

This tip fails closed at the database boundary for every insert and update path
when a non-null `provider_message_id` retains leading/trailing whitespace. Null
remains valid when the webhook payload has no message id. Length / ASCII-class
bounds stay with the open locale pin (#470). Edge outreach-webhook /
outreach-agent writers are not rewritten. Sibling columns `provider_event_id`
and `event_type`, and table `outreach_messages`, are untouched.

## Soft-seq recon

- Cherry-pick of `a87c9f13` onto tip **#1902** applied cleanly (no conflicts).
- Migration `20261201140000` →
  `20261211490000_outreach_event_provider_message_padded_identity_key_evidence.sql`
  past tip Gmail provider_subject padded `20261211480000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip outreach suites operate on `outreach_messages` / agent-run / enrollment
  tables, not `outreach_events.provider_message_id` inserts with padding —
  no leave-alone retarget.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with outreach provider_message_id locale pin #470.

## Alone-OK

Orthogonal to tip stack through #1902 (Gmail provider_subject padded / POS
integration sync_cursor padded / mise action rollback_reference padded /
activity trigger_reference padded / restaurant memory rule_reference padded /
activity related_entity_id padded / activity sequence_id padded / activity
related_entity_type padded / Gmail OAuth failure_code padded / Square OAuth
failure_code padded / operational-issue related-entity padded / purchase-line
raw description unpadded / purchase-line document reference padded / POS
integration external_location_id padded / mise-action trigger_reference padded
/ activity-event error_code padded / mise-action error_code padded /
supplier-email last_error_code padded / finding-decision finding_id padded /
activity-event trigger_type padded / restaurant-task padded /
supplier-delivery padded / activity-event idempotency padded /
finding-decision client/idempotency padded / mise-action idempotency padded /
action-outcome padded / supplier-confirmation idempotency padded /
restaurant-memory dedupe_key padded / modifier-recipe-adjustment padded /
operational-issue dedupe_key padded / recalculation padded / purchase-decision
padded / POS location padded / purchase-line unit/pack / normalized_item_key /
supplier item unique-key / supplier_sku / mise action trigger_type / supplier
confirmation reference / inventory actor_user_id / transfer-reason /
other-reason note / padded inventory identity / blank source_reference / source
allowlists / purchase-line consistency_flags / recorded_by / supersede-target /
credit-memo / credit-link / prediction facts / supplier-email failure-evidence /
mise_actions failure-evidence / Square OAuth failure / failed_at / claimed_at
evidence / Gmail OAuth failure / failed_at / claimed_at evidence). Soft additive
with outreach provider_message_id locale pin #470. Leave alone stockout reason
#1541 (needs UI #366), receive #670/#1108–#1109, and approval pairing
#1365/#1366. Do not also merge #1485/#1406 when this lands.

## Verification

- Assertion call sites from source: TS `assert.*` dedicated suite **35**;
  pgTAP plan=**11** (matches assertion call sites)
- `npm run typecheck` — passed
- dedicated `outreachEventProviderMessagePaddedIdentityKeyEvidence` — 4/4
- related padded/failure/unpadded/blank/identity suites — 237/237
  (241 including dedicated; 237 excluding this suite)
- `npm test` — 1693 total / 1686 pass / 0 fail / 7 cancelled
  (tip #1902 recorded 1689/1682/0/7; +4 dedicated; 7 cancelled
  recalculationCycles/withTimeout pattern reproduced)
- `security:static` / `security:backend` / `design:static` — passed
