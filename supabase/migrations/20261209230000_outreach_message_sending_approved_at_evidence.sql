-- Outreach message inserts that claim sending must carry approved_at.
--
-- `public.outreach_messages.approved_at` is nullable because draft / failed /
-- send_unknown / cancelled rows legitimately leave it null until a later
-- approval UPDATE stamps the timestamp. Soft table constraints only require
-- approved_at when status = 'approved'. Tip #1337 / ready #1665 closes null
-- approved_at on sent/delivered INSERT only; tip #1328 / ready #1663 closes
-- null sent_at on those terminal statuses. Hosted send transitions already
-- preserve approved_at on UPDATE into status = 'sending', but any INSERT that
-- reaches the table can still mint a sending message with approved_at null.
--
-- Authenticated client DML is revoked; service_role retains INSERT and can
-- still mint unapproved in-flight send claims directly. Draft writers INSERT
-- status = 'draft' or 'approved' (stamping approved_at only for approved)
-- until a later send path preserves approval evidence on UPDATE.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'sending' and approved_at is null. Draft / failure /
-- terminal sent inserts and mark-sending UPDATEs remain allowed — there is
-- intentionally no NOT NULL / status-implies-approval CHECK, because a CHECK
-- would block legitimate draft / failure rows and expand beyond this
-- INSERT-only tip boundary. Terminal sent/delivered approval-time inserts
-- stay with tip #1337 / ready #1665.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is never
-- rewritten. Nothing is relaxed.
-- Alone-OK vs tip stacks through #1666, including outreach message
-- sent/delivered approved_at (#1337 / ready #1665), sent_at (#1328 / ready
-- #1663), failure evidence (#1326 / ready #1661), and webhook-terminal
-- last_event_at (#1341 / ready #1666). Soft contested merge: stamp last_error
-- (#1661) and last_event_at (#1666) on the failed success fixture; sibling
-- tips do not INSERT sending success fixtures without approved_at.

create or replace function private.enforce_outreach_message_sending_approved_at_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status = 'sending'
    and new.approved_at is null
  then
    raise exception
      'Outreach message sending approval time is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_messages_sending_approved_at_evidence
  on public.outreach_messages;
create trigger outreach_messages_sending_approved_at_evidence
before insert on public.outreach_messages
for each row execute function private.enforce_outreach_message_sending_approved_at_evidence();

revoke all on function private.enforce_outreach_message_sending_approved_at_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_message_sending_approved_at_evidence() is
  'Fail closed: outreach_messages INSERT requires a non-null approved_at when status is sending. Draft/failure/terminal sent inserts and mark-sending UPDATEs remain permitted.';
