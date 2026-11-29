-- Outreach message inserts that claim suppressed must carry sent_at.
--
-- `public.outreach_messages.sent_at` is nullable because draft / approved /
-- sending / failed / send_unknown / cancelled / bounced / complained rows
-- legitimately leave it null until a later send UPDATE stamps the timestamp.
-- Soft table constraints only require approved_at when status = 'approved'.
-- Tip #1328 closes null sent_at on sent / delivered INSERT only. Tip #1350
-- closes null sent_at on bounced / complained INSERT only. Tips #1341 /
-- #1342 / #1354 close last_event_at / last_error / provider_message_id on
-- suppressed INSERT paths. Send-time inserts for suppressed remain
-- unconstrained on current main.
--
-- A provider suppression event implies the message was previously accepted
-- for delivery. Hosted send UPDATEs stamp sent_at together with status =
-- 'sent' and provider_message_id. The outreach webhook finds the row by
-- provider_message_id before UPDATEing into suppressed for email.suppressed
-- → provider_suppression, preserving the prior send timestamp. Pre-send
-- unsubscribe / cancel paths set draft / approved messages to cancelled, not
-- suppressed. Authenticated client DML is revoked; service_role retains
-- INSERT and can still mint suppressed claims with sent_at null.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'suppressed' and sent_at is null. Draft / approved /
-- sending / sent / delivered / failed / send_unknown / bounced / complained /
-- cancelled inserts and webhook UPDATEs remain allowed — there is
-- intentionally no NOT NULL / status-implies-timestamp CHECK, because a CHECK
-- would expand beyond this INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is
-- never rewritten. Nothing is relaxed.
-- Alone-OK vs tip stacks #1263–#1354, including outreach message sent_at on
-- sent/delivered (#1328) and bounce/complaint (#1350), and suppressed
-- last_event_at (#1341) / last_error (#1342) / provider_message_id (#1354).
-- Soft contested merge: fail fixtures stamp last_event_at, non-blank
-- last_error, and non-empty provider_message_id so #1341 / #1342 / #1354 do
-- not shadow this tip's exact error; #1341 / #1342 / #1350 / #1354 suppressed
-- leave-alone or success fixtures that omit sent_at need the send timestamp
-- once this lands. Leave bounced / complained without sent_at under #1350.
-- Leave cancelled / failed / send_unknown alone.

create or replace function private.enforce_outreach_message_suppressed_sent_at_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status = 'suppressed'
    and new.sent_at is null
  then
    raise exception
      'Outreach message send time is required for suppressed status'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_messages_suppressed_sent_at_evidence
  on public.outreach_messages;
create trigger outreach_messages_suppressed_sent_at_evidence
before insert on public.outreach_messages
for each row execute function private.enforce_outreach_message_suppressed_sent_at_evidence();

revoke all on function private.enforce_outreach_message_suppressed_sent_at_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_message_suppressed_sent_at_evidence() is
  'Fail closed: outreach_messages INSERT requires a non-null sent_at when status is suppressed. Draft/failure/cancelled/bounce/complaint inserts and webhook UPDATEs remain permitted.';
