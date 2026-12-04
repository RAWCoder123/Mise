# Fail closed blank or padded outreach message provider_message_id identity keys

Date: 2026-12-04  
Branch: `cursor/mise-outreach-message-provider-message-padded-identity-key-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of draft #1403

## Gap

`public.outreach_messages.provider_message_id` is nullable unique text with no
trim CHECK. Leading/trailing whitespace and whitespace-only values are
accepted. The unique constraint / partial unique index can invent a padded
twin beside an unpadded Resend-accepted row. Hosted outreach-agent stamps
`providerPayload.id` without btrim; outreach-webhook resolves with exact
equality, so a padded stored id and a trimmed webhook id diverge.

## Fix

- BEFORE INSERT OR UPDATE tip rejecting non-null
  `provider_message_id <> btrim(provider_message_id)`
- NOT VALID CHECK requiring trim-equality when non-null
- Domain validators with `invalid_provider_message_id_shape`
- Does **not** rewrite Edge outreach-agent / outreach-webhook
- Does **not** touch `outreach_events.provider_message_id` or
  `outreach_messages.idempotency_key`

## Compose

Alone-OK vs #1382–#1402. Soft additive with outreach provider_message_id
locale pin #470 (separate trigger/function/constraint; length/cntrl stay with
#470). Soft-null outreach status tips remain leave-alone; fixtures stay on
`draft` so those tips cannot shadow this tip's exact error.

## Verification

- `npm run typecheck`
- focused `tests/outreachMessageProviderMessagePaddedIdentityKeyEvidence.test.ts`
- `npm test`
- `npm run security:static` / `npm run security:backend` / `npm run design:static`
- pgTAP fixture committed with plan=11 from assertion call sites; Docker may
  be unavailable for local execution
