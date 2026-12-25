-- Outreach message inserts that claim bounced/complained/suppressed must
-- carry a non-empty last_error.
--
-- Soft-seq of alone-OK #1342 onto tip #1806. `public.outreach_messages.last_error`
-- is nullable because draft / approved / sending / sent / delivered /
-- cancelled rows legitimately leave it null. Soft table constraints only
-- require approved_at when status = 'approved'. Tip #1806 / #1661 closes
-- null / blank last_error on failed / send_unknown INSERT only; tip #1341 /
-- ready #1666 closes null last_event_at on delivered / bounced / complained /
-- failed / suppressed INSERT only. Hosted outreach-webhook already stamps
-- last_error on UPDATE into bounced / complained / suppressed, but any INSERT
-- that reaches the table can still mint those statuses with last_error null
-- or blank after trim.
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
-- Soft contested merge: tip bounce sent_at / provider_message_id (#1773 /
-- #1774) and suppressed provider_message_id / approved_at (#1776 / #1777)
-- fixtures already stamp last_error for coexistence; this tip's fail and
-- success fixtures stamp provider_message_id / sent_at / approved_at /
-- last_event_at so those tip guards do not shadow the exact suppression
-- last_error error. Leave delivered / failed / send_unknown / cancelled alone
-- (#1806 / tip #1783).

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
