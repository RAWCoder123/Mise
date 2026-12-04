# Fail closed blank or padded outreach event provider_event_id identity keys

Date: 2026-12-04  
Branch: `cursor/mise-outreach-event-provider-event-padded-identity-key-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of draft #1405

## Gap

`public.outreach_events.provider_event_id` is NOT NULL unique text with no
trim CHECK. Leading/trailing whitespace and whitespace-only values are
accepted on explicit insert/update. The unique constraint can invent a padded
twin beside an unpadded Svix webhook event id. Hosted outreach-webhook
persists the verified `svix-id` header as `provider_event_id` and treats
unique violations (23505) as successful replays, so a padded stored id and a
trimmed replay id diverge.

## Fix

- BEFORE INSERT OR UPDATE tip rejecting
  `provider_event_id <> btrim(provider_event_id)`
- NOT VALID CHECK requiring trim-equality
- Domain validators with `invalid_provider_event_id_shape`
- Does **not** rewrite Edge outreach-webhook / outreach-agent
- Does **not** touch `provider_message_id` or `event_type`

## Compose

Alone-OK vs #1382–#1404. Soft additive with outreach provider_event_id locale
pin #469 (separate trigger/function/constraint; length/charset stay with
#469). Soft additive with event_type cntrl pin #639. Fixtures use plain
`email.delivered` rows so locale/event_type tips cannot shadow this tip's
exact error.

## Verification

- `npm run typecheck`
- focused `tests/outreachEventProviderEventPaddedIdentityKeyEvidence.test.ts`
- `npm test`
- `npm run security:static` / `npm run security:backend` / `npm run design:static`
- pgTAP fixture committed with plan=10 from assertion call sites; Docker may
  be unavailable for local execution
