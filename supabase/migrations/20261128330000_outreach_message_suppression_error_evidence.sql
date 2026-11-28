-- Outreach message inserts that claim bounced/complained/suppressed must
-- carry a non-empty last_error.
--
-- `public.outreach_messages.last_error` is nullable because draft / approved /
-- sending / sent / delivered / cancelled rows legitimately leave it null.
-- Soft table constraints only require approved_at when status = 'approved'.
-- Tip #1326 closes null / blank last_error on failed / send_unknown INSERT
-- only; tip #1341 closes null last_event_at on delivered / bounced /
-- complained / failed / suppressed INSERT only. Hosted outreach-webhook
-- already stamps last_error on UPDATE into bounced / complained / suppressed,
-- but any INSERT that reaches the table can still mint those statuses with
-- last_error null or blank after trim.
--
-- Authenticated client DML is revoked; service_role retains INSERT and can
-- still mint unexplained bounce / complaint / suppression claims directly.
-- Draft writers INSERT status = 'draft' or 'approved' with last_error null
-- until a later webhook path stamps evidence on UPDATE.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'bounced', 'complained', or 'suppressed' and last_error
-- is null/blank after trim. Draft / delivered / failed inserts and webhook
-- UPDATEs remain allowed — there is intentionally no NOT NULL /
-- status-implies-error CHECK, because a CHECK would block legitimate draft /
-- delivered / cancelled rows and expand beyond this INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is never
-- rewritten. Nothing is relaxed.
-- Alone-OK vs tip stacks #1263–#1341, including outreach message failure
-- last_error (#1326) and last_event_at (#1341). Soft contested merge: #1341
-- bounced / complained / suppressed success fixtures that omit last_error
-- need the reason once this lands. Leave delivered / failed / send_unknown /
-- cancelled alone.

create or replace function private.enforce_outreach_message_suppression_error_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status in ('bounced', 'complained', 'suppressed')
    and nullif(btrim(new.last_error), '') is null
  then
    raise exception
      'Outreach message suppression evidence is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_messages_suppression_error_evidence
  on public.outreach_messages;
create trigger outreach_messages_suppression_error_evidence
before insert on public.outreach_messages
for each row execute function private.enforce_outreach_message_suppression_error_evidence();

revoke all on function private.enforce_outreach_message_suppression_error_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_message_suppression_error_evidence() is
  'Fail closed: outreach_messages INSERT requires a non-empty last_error when status is bounced, complained, or suppressed. Draft/delivered/failed inserts and webhook UPDATEs remain permitted.';
