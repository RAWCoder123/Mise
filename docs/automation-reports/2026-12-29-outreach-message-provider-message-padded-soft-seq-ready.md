# Soft-seq ready cut: outreach message provider_message_id padded identity

Date: 2026-12-29 10:00Z  
Alone-OK / main tip superseded: **#1488** (ready re-cut of **#1403**)  
Soft-seq ready PR branch: `cursor/mise-outreach-message-provider-message-padded-soft-seq-ready`  
Stacked on tip **#1905** @ `f234ce26` (`cursor/mise-outreach-message-idempotency-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `ed3a1865` → `f4025a81` + migration rename `47a4818f` + suppressed blank leave-alone

## Gap

`public.outreach_messages.provider_message_id` is nullable unique text with no
length or trim CHECK on current main. Leading/trailing whitespace and
whitespace-only values are therefore accepted. The unique constraint /
partial unique index on `provider_message_id` can invent a padded twin beside
an unpadded Resend-accepted row. Hosted outreach-agent stamps
`providerPayload.id` without btrim after a successful Resend send.
Outreach-webhook resolves messages with exact equality
(`.eq("provider_message_id", providerMessageId)`), so a padded stored Resend
id and a trimmed webhook id diverge. Trusted direct service_role
inserts/updates, fixtures, and future writers can stamp padding and invent a
parallel Resend message identity beside a clean send row. Webhook delivery
continuity and message↔event join can then miss the forged twin or collide on
conflict.

This tip fails closed at the database boundary for every insert and update path
when a non-null `provider_message_id` retains leading/trailing whitespace. Null
remains a valid draft/unsent state. Length and cntrl bounds stay with the open
ASCII-C locale pin (#470) when it lands. Edge outreach-agent / outreach-webhook
writers are not rewritten. Sibling columns `idempotency_key` and
`outreach_events` are untouched.

## Soft-seq recon

- Cherry-pick of `ed3a1865` onto tip **#1905** applied cleanly (no conflicts).
- Migration `20261201110000` →
  `20261211520000_outreach_message_provider_message_padded_identity_key_evidence.sql`
  past tip outreach message idempotency padded `20261211510000`.
- Dedicated TS suite migration path updated to the renamed file.
- Soft contested: tip `outreach_message_suppressed_provider_id_evidence` blank
  probe used `'   '`. Alphabetical BEFORE trigger order fires
  `outreach_messages_provider_message_padded_identity_key_evidence` before
  `outreach_messages_suppressed_provider_id_evidence`, so whitespace-only would
  observe the padded shape error instead of the exact suppressed required
  error. Leave-alone retarget: `'   '` → `''` (empty string still fails
  blank-after-trim under the suppressed tip).
- Bounce / sent-or-delivered blank `'   '` probes remain leave-alone: those
  tips' trigger names sort before the padded tip and still observe their exact
  required errors.
- Tip success fixtures already stamp unpadded `provider_message_id` values.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with outreach provider_message_id locale pin #470.

## Alone-OK

Orthogonal to tip stack through #1905 (outreach message idempotency_key padded
/ outreach event provider_event_id padded / outreach event provider_message_id
padded / Gmail provider_subject padded / POS integration sync_cursor padded /
mise action rollback_reference padded / activity trigger_reference padded /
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
evidence / Gmail OAuth failure / failed_at / claimed_at evidence). Soft additive
with outreach provider_message_id locale pin #470. Leave alone stockout reason
#1541 (needs UI #366), receive #670/#1108–#1109, and approval pairing
#1365/#1366. Do not also merge #1488/#1403 when this lands.

## Verification

- Assertion call sites from source: TS `assert.*` dedicated suite **34**;
  pgTAP plan=**11** (matches assertion call sites)
- `npm run typecheck` — passed
- dedicated `outreachMessageProviderMessagePaddedIdentityKeyEvidence` — 4/4
- related padded/failure/unpadded/blank/identity suites — 249/249
  (253 including dedicated; 249 excluding this suite)
- `npm test` — 1705 total / 1698 pass / 0 fail / 7 cancelled
  (tip #1905 recorded 1701/1694/0/7; +4 dedicated; 7 cancelled
  recalculationCycles/withTimeout pattern reproduced)
- `security:static` / `security:backend` / `design:static` — passed
