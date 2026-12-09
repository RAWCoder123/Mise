-- Outreach message inserts that claim delivered/bounced/complained/failed/
-- suppressed must carry last_event_at.
--
-- `public.outreach_messages.last_event_at` is nullable because draft /
-- approved / sending / sent / send_unknown / cancelled rows legitimately
-- leave it null until a later provider webhook UPDATE stamps the timestamp.
-- Soft table constraints only require approved_at when status = 'approved'.
-- Tip #1328 / ready #1663 closes null sent_at on sent/delivered INSERT;
-- tip #1337 / ready #1665 closes null approved_at on sent/delivered INSERT;
-- tip #1326 / ready #1661 closes null last_error on failed/send_unknown
-- INSERT. Hosted outreach-webhook already stamps last_event_at on UPDATE into
-- delivered / bounced / complained / failed / suppressed, but any INSERT that
-- reaches the table can still mint those statuses with last_event_at null.
--
-- Authenticated client DML is revoked; service_role retains INSERT and can
-- still mint untimed provider-event claims directly. Draft writers INSERT
-- status = 'draft' or 'approved' with last_event_at null until a later
-- webhook path stamps evidence on UPDATE.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'delivered', 'bounced', 'complained', 'failed', or
-- 'suppressed' and last_event_at is null. Draft / sent / cancelled inserts
-- and webhook UPDATEs remain allowed — there is intentionally no NOT NULL /
-- status-implies-timestamp CHECK, because a CHECK would block legitimate
-- draft / sent / cancelled rows and expand beyond this INSERT-only tip
-- boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is never
-- rewritten. Nothing is relaxed.
-- Alone-OK vs tip stacks through #1665, including outreach message sent_at
-- (#1328 / ready #1663), failure last_error (#1326 / ready #1661), and
-- approved_at on sent/delivered (#1337 / ready #1665). Soft-seq stamps
-- sent_at / approved_at / last_error on fixtures for coexistence with those
-- tips. Leave sent / send_unknown / cancelled alone — those paths do not
-- require a provider delivery event stamp on INSERT.

create or replace function private.enforce_outreach_message_last_event_at_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status in ('delivered', 'bounced', 'complained', 'failed', 'suppressed')
    and new.last_event_at is null
  then
    raise exception
      'Outreach message provider event time is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_messages_last_event_at_evidence
  on public.outreach_messages;
create trigger outreach_messages_last_event_at_evidence
before insert on public.outreach_messages
for each row execute function private.enforce_outreach_message_last_event_at_evidence();

revoke all on function private.enforce_outreach_message_last_event_at_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_message_last_event_at_evidence() is
  'Fail closed: outreach_messages INSERT requires a non-null last_event_at when status is delivered, bounced, complained, failed, or suppressed. Draft/sent/cancelled inserts and webhook UPDATEs remain permitted.';
