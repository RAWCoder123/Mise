# Soft-seq ready cut: outreach message idempotency_key padded identity

Date: 2026-12-29 09:00Z  
Alone-OK / main tip superseded: **#1487** (ready re-cut of **#1404**)  
Soft-seq ready PR branch: `cursor/mise-outreach-message-idempotency-padded-soft-seq-ready`  
Stacked on tip **#1904** @ `b2f78894` (`cursor/mise-outreach-event-provider-event-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `e2e01256` → `3f89e85a` + migration rename `aa4df1a2`

## Gap

`public.outreach_messages.idempotency_key` is NOT NULL unique text with a clean
column-default mint and no trim CHECK on current main. Leading/trailing
whitespace and whitespace-only values are therefore accepted on every explicit
insert/update path. The unique constraint on `idempotency_key` can invent a
padded twin beside an unpadded Resend Idempotency-Key row. Hosted
outreach-agent reads the stored key and forwards it as the Resend
`Idempotency-Key` header without btrim. Trusted direct service_role
inserts/updates, fixtures, and future writers can stamp padding and invent a
parallel send identity beside a clean draft/sent row. Resend send dedupe and
replay can then miss the forged twin or collide on conflict.

This tip fails closed at the database boundary for every insert and update path
when `idempotency_key` retains leading/trailing whitespace. Length and charset
bounds stay with the open ASCII-C locale pin (#471) when it lands. Edge
outreach-agent / outreach-webhook writers are not rewritten. Sibling columns
`provider_message_id` and `outreach_events` are untouched.

## Soft-seq recon

- Cherry-pick of `e2e01256` onto tip **#1904** applied cleanly (no conflicts).
- Migration `20261201120000` →
  `20261211510000_outreach_message_idempotency_padded_identity_key_evidence.sql`
  past tip outreach provider_event padded `20261211500000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip outreach_messages fixtures omit `idempotency_key` and rely on the
  default-minted unpadded key — no leave-alone retarget.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with outreach idempotency_key locale pin #471.

## Alone-OK

Orthogonal to tip stack through #1904 (outreach event provider_event_id
padded / outreach event provider_message_id padded / Gmail provider_subject
padded / POS integration sync_cursor padded / mise action rollback_reference
padded / activity trigger_reference padded / restaurant memory rule_reference
padded / activity related_entity_id padded / activity sequence_id padded /
activity related_entity_type padded / Gmail OAuth failure_code padded / Square
OAuth failure_code padded / operational-issue related-entity padded /
purchase-line raw description unpadded / purchase-line document reference
padded / POS integration external_location_id padded / mise-action
trigger_reference padded / activity-event error_code padded / mise-action
error_code padded / supplier-email last_error_code padded / finding-decision
finding_id padded / activity-event trigger_type padded / restaurant-task
padded / supplier-delivery padded / activity-event idempotency padded /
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
with outreach idempotency_key locale pin #471. Leave alone stockout reason
#1541 (needs UI #366), receive #670/#1108–#1109, and approval pairing
#1365/#1366. Do not also merge #1487/#1404 when this lands.

## Verification

- Assertion call sites from source: TS `assert.*` dedicated suite **32**;
  pgTAP plan=**11** (matches assertion call sites)
- `npm run typecheck` — passed
- dedicated `outreachMessageIdempotencyPaddedIdentityKeyEvidence` — 4/4
- related padded/failure/unpadded/blank/identity suites — 245/245
  (249 including dedicated; 245 excluding this suite)
- `npm test` — 1701 total / 1694 pass / 0 fail / 7 cancelled
  (tip #1904 recorded 1697/1690/0/7; +4 dedicated; 7 cancelled
  recalculationCycles/withTimeout pattern reproduced)
- `security:static` / `security:backend` / `design:static` — passed
