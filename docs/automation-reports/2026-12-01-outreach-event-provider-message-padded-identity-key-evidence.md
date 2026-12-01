# Fail closed blank or padded outreach event provider_message_id identity keys

Date: 2026-12-01  
Branch: `cursor/mise-outreach-event-provider-message-padded-identity-key-evidence-main`  
Base: `origin/main` @ `78da7376`

## Gap

`public.outreach_events.provider_message_id` is nullable text with no trim
CHECK. Leading/trailing whitespace and whitespace-only values are accepted on
explicit insert/update. The column is not unique on `outreach_events` (weaker
than a unique twin invent), but padded values break exact-equality correlation
with `public.outreach_messages.provider_message_id` and audit continuity for
the Resend message identity on each webhook event row. Hosted outreach-webhook
persists `readProviderMessageId(data)` without btrim.

## Fix

- BEFORE INSERT OR UPDATE tip rejecting non-null
  `provider_message_id <> btrim(provider_message_id)`
- NOT VALID CHECK requiring trim-equality when non-null
- Domain validators with `invalid_provider_message_id_shape`
- Does **not** rewrite Edge outreach-webhook / outreach-agent
- Does **not** touch `provider_event_id` or `event_type`
- Does **not** alter `outreach_messages`

## Compose

Alone-OK vs #1382–#1405. Soft additive with outreach provider_message_id
locale pin #470 (separate trigger/function/constraint; length/charset stay
with #470). Orthogonal to outreach_messages.provider_message_id padded tip
#1403 and outreach_events.provider_event_id padded tip #1405. Fixtures use
plain `email.delivered` rows so locale/event_type tips cannot shadow this
tip's exact error.

## Verification

- `npm run typecheck`
- focused `tests/outreachEventProviderMessagePaddedIdentityKeyEvidence.test.ts`
- `npm test`
- `npm run security:static` / `npm run security:backend` / `npm run design:static`
- pgTAP fixture committed with plan=11 from assertion call sites; Docker may
  be unavailable for local execution
