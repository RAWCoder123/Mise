-- Outreach message inserts that claim bounced or complained must carry sent_at.
--
-- `public.outreach_messages.sent_at` is nullable because draft / approved /
-- sending / failed / send_unknown / cancelled / suppressed rows legitimately
-- leave it null until a later send UPDATE stamps the timestamp. Soft table
-- constraints only require approved_at when status = 'approved'. Tip #1328
-- closes null sent_at on sent / delivered INSERT only. Tips #1341 / #1342
-- close null last_event_at / blank last_error on bounce / complaint /
-- suppression INSERT paths. Send-time inserts for bounce and complaint remain
-- unconstrained on current main.
--
-- A bounce or spam complaint from the provider implies the message was
-- previously accepted for delivery. Hosted send UPDATEs stamp sent_at before
-- any later webhook UPDATE into bounced / complained (which preserves the
-- prior send timestamp). Authenticated client DML is revoked; service_role
-- retains INSERT and can still mint bounced / complained claims with sent_at
-- null.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'bounced' or 'complained' and sent_at is null. Draft /
-- approved / sending / sent / delivered / failed / send_unknown / cancelled /
-- suppressed inserts and webhook UPDATEs remain allowed — there is
-- intentionally no NOT NULL / status-implies-timestamp CHECK, because a CHECK
-- would expand beyond this INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is
-- never rewritten. Nothing is relaxed.
-- Alone-OK vs tip stacks #1263–#1349, including outreach message sent_at on
-- sent/delivered (#1328), last_event_at (#1341), and suppression last_error
-- (#1342). Soft contested merge: fail fixtures stamp last_event_at and
-- non-blank last_error so #1341 / #1342 do not shadow this tip's exact error;
-- #1341 / #1342 bounce / complaint success fixtures that omit sent_at need
-- the send timestamp once this lands. Leave suppressed alone.

create or replace function private.enforce_outreach_message_bounce_sent_at_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status in ('bounced', 'complained')
    and new.sent_at is null
  then
    raise exception
      'Outreach message send time is required for bounce or complaint status'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_messages_bounce_sent_at_evidence
  on public.outreach_messages;
create trigger outreach_messages_bounce_sent_at_evidence
before insert on public.outreach_messages
for each row execute function private.enforce_outreach_message_bounce_sent_at_evidence();

revoke all on function private.enforce_outreach_message_bounce_sent_at_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_message_bounce_sent_at_evidence() is
  'Fail closed: outreach_messages INSERT requires a non-null sent_at when status is bounced or complained. Draft/failure/cancelled/suppressed inserts and webhook UPDATEs remain permitted.';
