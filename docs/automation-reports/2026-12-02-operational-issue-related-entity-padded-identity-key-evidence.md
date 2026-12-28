# Operational issue related-entity padded identity key evidence

Date: 2026-12-02  
Baseline: `origin/main` @ `78da7376`  
PR tip: Fail closed blank or padded operational issue related-entity identity keys

## Gap

`public.operational_issues.related_entity_id` and `related_entity_type` are
nullable text with no shape CHECK on current main. Leading / trailing
whitespace and whitespace-only values are accepted. Hosted
`private.capture_operational_activity` (purchase_recommendations sync) stamps
literal `inventory_item` and `inventory_item_id::text`, so the happy path
stores trimmed correlational related-entity identities. Trusted direct
inserts, fixtures, and future writers can still stamp padding and invent
durable related-entity identities that no longer exact-equal sibling
`activity_events.related_entity_id` / `related_entity_type` correlation used
for audit replay and filtering.

## Fix

- Domain: `invalid_identity_key_shape` via
  `validateOperationalIssueRelatedEntityIdEvidence` /
  `validateOperationalIssueRelatedEntityTypeEvidence` and matching assert
  helpers
- Additive BEFORE INSERT tip + NOT VALID CHECKs requiring
  `related_entity_id = btrim(related_entity_id)` and
  `related_entity_type = btrim(related_entity_type)` when non-null
- pgTAP plan=15 from assertion call sites
- Does not rewrite `private.capture_operational_activity` or the
  purchase_recommendations sync trigger
- Does not cover `dedupe_key` (owned by #1391)

## Alone-OK

Orthogonal to #1382–#1423 (including operational_issues.dedupe_key #1391 and
activity related-entity tips #1414/#1416). Soft additive with
operational_issues.related_entity_id cntrl locale pin #617 and
related_entity_type cntrl locale pin #616.

## Verification

- `npm run typecheck` — passed
- focused suite 6/6 — passed
  (`operationalIssueRelatedEntityPaddedIdentityKeyEvidence`)
- `npm test` → 689 / 689 pass / 0 fail / 0 cancelled
- `npm run security:static` + `security:backend` + `design:static` — passed
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
