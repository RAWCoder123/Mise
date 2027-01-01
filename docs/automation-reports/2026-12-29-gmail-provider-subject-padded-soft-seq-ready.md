# Soft-seq ready cut: Gmail credential provider_subject padded identity

Date: 2026-12-29 06:00Z  
Alone-OK / main tip superseded: **#1484** (ready re-cut of **#1407**)  
Soft-seq ready PR branch: `cursor/mise-gmail-provider-subject-padded-soft-seq-ready`  
Stacked on tip **#1901** @ `9de8280d` (`cursor/mise-pos-integration-sync-cursor-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `85a3880b` + migration rename

## Gap

`private.gmail_credentials.provider_subject` is NOT NULL and bounded only by
`length(...) between 1 and 255` on current main — no trim-equality. Leading /
trailing whitespace and whitespace-only values of length 1–255 are accepted.
`restaurant_id` is unique (one credential per restaurant), so this is a weaker
invent than a globally unique twin, but padded values still corrupt the durable
Google account identity bound 1:1 to a restaurant Gmail credential for
supplier-email send, reconnect continuity, and exact-equality audit of the OAuth
subject. Hosted `private.service_complete_gmail_oauth` validates length but does
not btrim before INSERT/UPDATE. Edge `gmail-oauth-callback` reads Google
`sub` through `stringField` without trimming and forwards it as
`p_provider_subject`. Trusted direct service_role inserts/updates, fixtures,
and future writers can stamp padding and store a provider_subject that no
longer matches Google's trimmed subject or a later reconnect payload.

This tip fails closed at the database boundary for every insert and update path
when `provider_subject` retains leading/trailing whitespace. Length / ASCII-class
bounds stay with the open locale pin (#464). OAuth complete and Edge
`gmail-oauth-callback` / `_shared/gmail` writers are not rewritten.

## Soft-seq recon

- Cherry-pick of `85a3880b` onto tip **#1901** applied cleanly (no conflicts).
- Migration `20261201150000` →
  `20261211480000_gmail_provider_subject_padded_identity_key_evidence.sql`
  past tip POS integration sync_cursor padded `20261211470000`.
- Dedicated TS suite migration path updated to the renamed file.
- Tip already has Gmail OAuth `failure_code` padded (#1894 /
  `20261211400000`) and Gmail OAuth failure/failed_at/claimed_at evidence.
  Different table / column / trigger / constraint names; soft additive.
  Tip Gmail OAuth failure probes do not insert into `gmail_credentials` —
  no leave-alone retarget.
- Tip `supplier_send_integrity` fixtures stamp trimmed `provider_subject`
  values (`mise-003b-relinked-subject`) — no leave-alone retarget.
- Function/trigger/constraint names do not collide with tip stack.
- Soft additive with Gmail provider_subject locale pin #464.

## Alone-OK

Orthogonal to tip stack through #1901 (POS integration sync_cursor padded /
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
with Gmail provider_subject locale pin #464. Leave alone stockout reason #1541
(needs UI #366), receive #670/#1108–#1109, and approval pairing #1365/#1366. Do
not also merge #1484/#1407 when this lands.

## Verification

- Assertion call sites from source: TS `assert.*` dedicated suite **29**;
  pgTAP plan=**10** (matches assertion call sites)
- `npm run typecheck` — passed
- dedicated `gmailProviderSubjectPaddedIdentityKeyEvidence` — 4/4
- related padded/failure/unpadded/blank/identity suites — 233/233
  (237 including dedicated; 233 excluding this suite)
- `npm test` — 1689 total / 1682 pass / 0 fail / 7 cancelled
  (tip #1901 recorded 1685/1685/0/0; +4 dedicated; 7 cancelled
  recalculationCycles/withTimeout pattern reproduced here)
- `security:static` / `security:backend` / `design:static` — passed
