# Fail closed blank or padded outreach message idempotency_key identity keys

Date: 2026-12-04  
Branch: `cursor/mise-outreach-message-idempotency-padded-identity-key-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of draft #1404

## Gap

`public.outreach_messages.idempotency_key` is NOT NULL unique text with a clean
column-default mint and no trim CHECK. Leading/trailing whitespace and
whitespace-only values are accepted on explicit insert/update. The unique
constraint can invent a padded twin beside an unpadded Resend Idempotency-Key
row. Hosted outreach-agent forwards the stored key as the Resend
`Idempotency-Key` header without btrim, so a padded stored key and a trimmed
replay key diverge.

## Fix

- BEFORE INSERT OR UPDATE tip rejecting
  `idempotency_key <> btrim(idempotency_key)`
- NOT VALID CHECK requiring trim-equality
- Domain validators with `invalid_idempotency_key_shape`
- Does **not** rewrite Edge outreach-agent / outreach-webhook
- Does **not** touch `provider_message_id` or `outreach_events`

## Compose

Alone-OK vs #1382–#1403. Soft additive with outreach idempotency_key locale
pin #471 (separate trigger/function/constraint; length/charset stay with
#471). Soft-null outreach status tips remain leave-alone; fixtures stay on
`draft` so those tips cannot shadow this tip's exact error.

## Verification

- `npm run typecheck`
- focused `tests/outreachMessageIdempotencyPaddedIdentityKeyEvidence.test.ts`
- `npm test`
- `npm run security:static` / `npm run security:backend` / `npm run design:static`
- pgTAP fixture committed with plan=11 from assertion call sites; Docker may
  be unavailable for local execution
