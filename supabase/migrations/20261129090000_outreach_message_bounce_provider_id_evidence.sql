-- Outreach message inserts that claim bounced or complained must carry
-- provider_message_id.
--
-- `public.outreach_messages.provider_message_id` is nullable because draft /
-- approved / sending / failed / send_unknown / suppressed / cancelled rows
-- legitimately leave it null until a later send UPDATE stamps the provider
-- identity. Soft table constraints do not require provider_message_id when
-- status = 'bounced' or 'complained'. Tip #1352 closes null / blank
-- provider_message_id on sent / delivered INSERT only. Tips #1341 / #1342 /
-- #1350 / #1351 close last_event_at / last_error / sent_at / approved_at on
-- bounce / complaint INSERT paths. Provider-identity inserts for bounce and
-- complaint remain unconstrained on current main.
--
-- A bounce or spam complaint from the provider implies the message was
-- previously accepted for delivery and carries a durable provider message
-- id. Hosted send stamps provider_message_id together with status = 'sent'.
-- The outreach webhook finds the row by provider_message_id before UPDATEing
-- into bounced / complained, so real webhook paths always retain that
-- identity. Authenticated client DML is revoked; service_role retains INSERT
-- and can still mint bounced / complained claims with provider_message_id
-- null or blank after trim.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'bounced' or 'complained' and provider_message_id is
-- null/blank after trim. Draft / approved / sending / sent / delivered /
-- failed / send_unknown / suppressed / cancelled inserts and webhook
-- UPDATEs remain allowed — there is intentionally no NOT NULL /
-- status-implies-provider-id CHECK, because a CHECK would expand beyond this
-- INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is
-- never rewritten. Nothing is relaxed.
-- Alone-OK vs tip stacks #1263–#1352, including outreach message
-- provider_message_id on sent/delivered (#1352), bounce/complaint sent_at
-- (#1350), approved_at (#1351), last_event_at (#1341), and last_error
-- (#1342). Soft contested merge: fail fixtures stamp sent_at, approved_at,
-- last_event_at, and non-blank last_error so #1350 / #1351 / #1341 / #1342
-- do not shadow this tip's exact error; #1350 / #1351 / #1341 / #1342 bounce
-- / complaint success fixtures that omit provider_message_id need the
-- provider id once this lands. Leave suppressed / cancelled / failed /
-- send_unknown alone. Leave sent / delivered without provider_message_id
-- under #1352.

create or replace function private.enforce_outreach_message_bounce_provider_id_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status in ('bounced', 'complained')
    and nullif(btrim(new.provider_message_id), '') is null
  then
    raise exception
      'Outreach message provider message id is required for bounce or complaint status'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_messages_bounce_provider_id_evidence
  on public.outreach_messages;
create trigger outreach_messages_bounce_provider_id_evidence
before insert on public.outreach_messages
for each row execute function private.enforce_outreach_message_bounce_provider_id_evidence();

revoke all on function private.enforce_outreach_message_bounce_provider_id_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_message_bounce_provider_id_evidence() is
  'Fail closed: outreach_messages INSERT requires a non-empty provider_message_id when status is bounced or complained. Draft/failure/cancelled/suppression inserts and webhook UPDATEs remain permitted.';
