-- Outreach message inserts that claim suppressed must carry approved_at.
--
-- `public.outreach_messages.approved_at` is nullable because draft / failed /
-- send_unknown / cancelled / bounced / complained rows legitimately leave it
-- null until a later approval UPDATE stamps the timestamp. Soft table
-- constraints only require approved_at when status = 'approved'. Tip #1337
-- closes null approved_at on sent / delivered INSERT only; tip #1339 closes
-- null approved_at on sending INSERT only; tip #1351 closes null approved_at
-- on bounced / complained INSERT only. Tips #1341 / #1342 / #1354 / #1355
-- close last_event_at / last_error / provider_message_id / sent_at on
-- suppressed INSERT paths. Approval-time inserts for suppressed remain
-- unconstrained on current main.
--
-- A provider suppression event implies the message was previously accepted
-- for delivery through an approved send path. Hosted draft writers stamp
-- approved_at when status becomes approved (including the auto-approve path).
-- Send and webhook UPDATEs into suppressed for email.suppressed →
-- provider_suppression preserve the prior approval timestamp. Pre-send
-- unsubscribe / cancel paths set draft / approved messages to cancelled, not
-- suppressed. Authenticated client DML is revoked; service_role retains
-- INSERT and can still mint suppressed claims with approved_at null.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'suppressed' and approved_at is null. Draft / approved /
-- sending / sent / delivered / failed / send_unknown / bounced / complained /
-- cancelled inserts and webhook UPDATEs remain allowed — there is
-- intentionally no NOT NULL / status-implies-approval CHECK, because a CHECK
-- would expand beyond this INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is
-- never rewritten. Nothing is relaxed.
-- Alone-OK vs tip stacks through #1679, including outreach message
-- approved_at on sent/delivered (#1337 / ready #1665), sending (#1339), and
-- bounce/complaint (#1351), suppressed sent_at (#1355) / last_event_at
-- (#1341 / ready #1666) / last_error (#1342) / provider_message_id (#1354),
-- cancelled last_error (#1357 / ready #1678), and openai model_name
-- (#1359 / ready #1679). Soft contested merge: fail fixtures stamp sent_at,
-- last_event_at, non-blank last_error, and non-empty provider_message_id so
-- #1355 / #1341 / #1342 / #1354 do not shadow this tip's exact error; failed
-- leave-alone stamps last_error and last_event_at for #1326 / #1661 / #1341
-- / #1666; #1355 / #1341 / #1342 / #1354 suppressed leave-alone or success
-- fixtures that omit approved_at need the approval timestamp once this lands.
-- Leave bounced / complained under #1351. Leave cancelled / failed /
-- send_unknown alone. Leave deterministic_fallback openai model_name alone
-- under #1679.

create or replace function private.enforce_outreach_message_suppressed_approved_at_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status = 'suppressed'
    and new.approved_at is null
  then
    raise exception
      'Outreach message approval time is required for suppressed status'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_messages_suppressed_approved_at_evidence
  on public.outreach_messages;
create trigger outreach_messages_suppressed_approved_at_evidence
before insert on public.outreach_messages
for each row execute function private.enforce_outreach_message_suppressed_approved_at_evidence();

revoke all on function private.enforce_outreach_message_suppressed_approved_at_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_message_suppressed_approved_at_evidence() is
  'Fail closed: outreach_messages INSERT requires a non-null approved_at when status is suppressed. Draft/failure/cancelled/bounce/complaint inserts and webhook UPDATEs remain permitted.';
