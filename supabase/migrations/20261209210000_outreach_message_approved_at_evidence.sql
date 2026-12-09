-- Outreach message inserts that claim sent/delivered must carry approved_at.
--
-- `public.outreach_messages.approved_at` is nullable because draft / failed /
-- send_unknown / cancelled rows legitimately leave it null until a later
-- approval UPDATE stamps the timestamp. Soft table constraints only require
-- approved_at when status = 'approved'. Tip #1328 / ready #1663 closes null
-- sent_at on sent/delivered INSERT only. Hosted send transitions already
-- preserve approved_at on UPDATE into status = 'sent', but any INSERT that
-- reaches the table can still mint a sent or delivered message with
-- approved_at null.
--
-- Authenticated client DML is revoked; service_role retains INSERT and can
-- still mint unapproved terminal send claims directly. Draft writers INSERT
-- status = 'draft' or 'approved' (stamping approved_at only for approved)
-- until a later send path preserves approval evidence on UPDATE.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'sent' or 'delivered' and approved_at is null. Draft /
-- failure inserts and mark-sent UPDATEs remain allowed — there is
-- intentionally no NOT NULL / status-implies-approval CHECK, because a CHECK
-- would block legitimate draft / failure rows and expand beyond this
-- INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is never
-- rewritten. Nothing is relaxed.
-- Alone-OK vs tip stacks through #1664, including outreach message sent_at
-- (#1328 / ready #1663) and failure evidence (#1326 / ready #1661). Soft-seq
-- stamps sent_at / last_event_at / last_error on success fixtures for
-- coexistence with those tips and draft #1341.

create or replace function private.enforce_outreach_message_approved_at_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status in ('sent', 'delivered')
    and new.approved_at is null
  then
    raise exception
      'Outreach message approval time is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_messages_approved_at_evidence
  on public.outreach_messages;
create trigger outreach_messages_approved_at_evidence
before insert on public.outreach_messages
for each row execute function private.enforce_outreach_message_approved_at_evidence();

revoke all on function private.enforce_outreach_message_approved_at_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_message_approved_at_evidence() is
  'Fail closed: outreach_messages INSERT requires a non-null approved_at when status is sent or delivered. Draft/failure inserts and mark-sent UPDATEs remain permitted.';
