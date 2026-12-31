# Soft-seq ready cut: outreach event provider_event_id padded identity

Date: 2026-12-29 08:00Z  
Alone-OK / main tip superseded: **#1486** (ready re-cut of **#1405**)  
Soft-seq ready PR branch: `cursor/mise-outreach-event-provider-event-padded-soft-seq-ready`  
Stacked on tip **#1903** @ `8fac74d7` (`cursor/mise-outreach-event-provider-message-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `860fd86b` → `19d2c890` + migration rename `f5720077`

## Gap

`public.outreach_events.provider_event_id` is NOT NULL unique text with no
trim CHECK on current main. Leading/trailing whitespace and whitespace-only
values are therefore accepted on every explicit insert/update path. The unique
constraint on `provider_event_id` can invent a padded twin beside an unpadded
Svix webhook event id. Hosted outreach-webhook persists the verified Svix
`svix-id` header as `provider_event_id` and treats unique violations (23505)
as successful replays. Trusted direct service_role inserts/updates, fixtures,
and future writers can stamp padding and invent a parallel webhook identity
beside a clean delivery-event row. Svix replay dedupe can then miss the forged
twin and re-apply outbound side effects under a second event identity.

This tip fails closed at the database boundary for every insert and update path
when `provider_event_id` retains leading/trailing whitespace. Length and
charset bounds stay with the open ASCII-C locale pin (#469) when it lands.
Edge outreach-webhook / outreach-agent writers are not rewritten. Sibling
columns `provider_message_id` and `event_type` are untouched.

## Soft-seq recon

- Cherry-pick of `860fd86b` onto tip **#1903** applied cleanly (no conflicts).
- Migration `20261201130000` →
  `20261211500000_outreach_event_provider_event_padded_identity_key_evidence.sql`
  past tip outreach provider_message padded `20261211490000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip outreach suites that INSERT into `outreach_events` use unpadded
  `provider_event_id` values while probing `provider_message_id` padding —
  no leave-alone retarget.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with outreach provider_event_id locale pin #469.

## Alone-OK

Orthogonal to tip stack through #1903 (outreach event provider_message_id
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
with outreach provider_event_id locale pin #469. Leave alone stockout reason
#1541 (needs UI #366), receive #670/#1108–#1109, and approval pairing
#1365/#1366. Do not also merge #1486/#1405 when this lands.

## Verification

- Assertion call sites from source: TS `assert.*` dedicated suite **32**;
  pgTAP plan=**10** (matches assertion call sites)
- `npm run typecheck` — passed
- dedicated `outreachEventProviderEventPaddedIdentityKeyEvidence` — 4/4
- related padded/failure/unpadded/blank/identity suites — 241/241
  (245 including dedicated; 241 excluding this suite)
- `npm test` — 1697 total / 1690 pass / 0 fail / 7 cancelled
  (tip #1903 recorded 1693/1686/0/7; +4 dedicated; 7 cancelled
  recalculationCycles/withTimeout pattern reproduced)
- `security:static` / `security:backend` / `design:static` — passed
