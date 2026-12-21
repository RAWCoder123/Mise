-- Outreach message inserts that claim cancelled must carry last_error.
--
-- `public.outreach_messages.last_error` is nullable because draft / approved /
-- sending / sent / delivered rows legitimately leave it null. Hosted cancel
-- transitions already stamp a bounded reason into last_error when UPDATEing
-- draft / approved messages to cancelled, but any INSERT that reaches the
-- table can still mint a cancelled message with last_error null or blank
-- after trim.
--
-- Tip #1326 / ready #1661 closes null / blank last_error on failed /
-- send_unknown INSERT only. Tip #1342 closes null / blank last_error on
-- bounced / complained / suppressed INSERT only. Authenticated client DML is
-- revoked; service_role retains INSERT and can still mint unexplained
-- cancellations directly. Draft writers INSERT status = 'draft' or 'approved'
-- with last_error null until a later cancel path stamps evidence on UPDATE.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'cancelled' and last_error is null/blank after trim.
-- Draft / sent / failed / suppressed inserts and cancellation UPDATEs remain
-- allowed — there is intentionally no NOT NULL / status-implies-error CHECK,
-- because a CHECK would block legitimate draft / sent rows.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is never
-- rewritten. Nothing is relaxed.
-- Soft-seq onto tip #1782 (openai model evidence). Soft contested merge: stamp
-- provider_message_id, sent_at, and approved_at on sent leave-alone for tip
-- stacks through #1775/#1776/#1777; stamp last_error and last_event_at on
-- failed leave-alone for #1773/#1774 and tip failed/send_unknown evidence.
-- Leave failed / send_unknown under tip #1326/#1661 lineage. Leave bounced /
-- complained / suppressed under tip #1342 lineage. Campaign fixtures stay
-- draft so tip activated_at tips (#1778/#1779) do not fire. Message fixtures
-- use deterministic_fallback so tip openai model tip (#1782) does not fire.
-- Ready re-cut of alone-OK #1678 / draft #1357. Forward-dated past tip
-- 20261210270000 openai model evidence.

create or replace function private.enforce_outreach_message_cancelled_error_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status = 'cancelled'
    and nullif(btrim(new.last_error), '') is null
  then
    raise exception
      'Outreach message cancellation evidence is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_messages_cancelled_error_evidence
  on public.outreach_messages;
create trigger outreach_messages_cancelled_error_evidence
before insert on public.outreach_messages
for each row execute function private.enforce_outreach_message_cancelled_error_evidence();

revoke all on function private.enforce_outreach_message_cancelled_error_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_message_cancelled_error_evidence() is
  'Fail closed: outreach_messages INSERT requires a non-empty last_error when status is cancelled. Draft/sent/failed/suppressed inserts and cancellation UPDATEs remain permitted.';
