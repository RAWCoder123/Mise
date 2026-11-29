-- Outreach message inserts that claim bounced or complained must carry approved_at.
--
-- `public.outreach_messages.approved_at` is nullable because draft / failed /
-- send_unknown / cancelled / suppressed rows legitimately leave it null until
-- a later approval UPDATE stamps the timestamp. Soft table constraints only
-- require approved_at when status = 'approved'. Tip #1337 closes null
-- approved_at on sent / delivered INSERT only; tip #1339 closes null
-- approved_at on sending INSERT only. Tips #1341 / #1342 / #1350 close
-- last_event_at / last_error / sent_at evidence on bounce / complaint INSERT
-- paths. Approval-time inserts for bounce and complaint remain unconstrained
-- on current main.
--
-- A bounce or spam complaint from the provider implies the message was
-- previously accepted for delivery through an approved send path. Hosted
-- draft writers stamp approved_at when status becomes approved (including the
-- auto-approve path). Send and webhook UPDATEs into bounced / complained
-- preserve the prior approval timestamp. Authenticated client DML is revoked;
-- service_role retains INSERT and can still mint bounced / complained claims
-- with approved_at null.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'bounced' or 'complained' and approved_at is null. Draft /
-- approved / sending / sent / delivered / failed / send_unknown / cancelled /
-- suppressed inserts and webhook UPDATEs remain allowed — there is
-- intentionally no NOT NULL / status-implies-approval CHECK, because a CHECK
-- would expand beyond this INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is
-- never rewritten. Nothing is relaxed.
-- Alone-OK vs tip stacks #1263–#1350, including outreach message approved_at
-- on sent/delivered (#1337) and sending (#1339), bounce/complaint sent_at
-- (#1350), last_event_at (#1341), and last_error (#1342). Soft contested
-- merge: fail fixtures stamp sent_at, last_event_at, and non-blank last_error
-- so #1350 / #1341 / #1342 do not shadow this tip's exact error; #1350 /
-- #1341 / #1342 bounce / complaint success fixtures that omit approved_at
-- need the approval timestamp once this lands. Leave suppressed alone.

create or replace function private.enforce_outreach_message_bounce_approved_at_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status in ('bounced', 'complained')
    and new.approved_at is null
  then
    raise exception
      'Outreach message approval time is required for bounce or complaint status'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_messages_bounce_approved_at_evidence
  on public.outreach_messages;
create trigger outreach_messages_bounce_approved_at_evidence
before insert on public.outreach_messages
for each row execute function private.enforce_outreach_message_bounce_approved_at_evidence();

revoke all on function private.enforce_outreach_message_bounce_approved_at_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_message_bounce_approved_at_evidence() is
  'Fail closed: outreach_messages INSERT requires a non-null approved_at when status is bounced or complained. Draft/failure/cancelled/suppressed inserts and webhook UPDATEs remain permitted.';
