-- Outreach message inserts that claim failed/send_unknown must carry
-- last_error.
--
-- `public.outreach_messages.last_error` is nullable because draft / approved /
-- sending / sent / delivered rows legitimately leave it null. Hosted fail and
-- send_unknown transitions already stamp a bounded reason into last_error, but
-- any INSERT that reaches the table can still mint a failed or send_unknown
-- message with last_error null or blank after trim.
--
-- Authenticated client DML is revoked; service_role retains INSERT and can
-- still mint unexplained failures directly. Draft writers INSERT status =
-- 'draft' or 'approved' with last_error null until a later fail / send_unknown
-- path stamps evidence on UPDATE.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'failed' or 'send_unknown' and last_error is null/blank
-- after trim. Draft / sent inserts and failure UPDATEs remain allowed — there
-- is intentionally no NOT NULL / status-implies-error CHECK, because a CHECK
-- would block legitimate draft / sent rows.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is never
-- rewritten. Nothing is relaxed.
-- Soft-seq of alone-OK #1661 / draft #1326 onto tip #1805. Orthogonal to tip
-- stacks through #1805, including cancelled last_error (#1783), sent/delivered
-- provider_message_id (#1775), bounce/complaint sent_at and provider id
-- (#1773/#1774), suppressed provider id / approved_at (#1776/#1777), openai
-- model_name (#1782), and Gmail connected sender (#1805). Sibling of
-- supplier-email delivery failure evidence (#1652 / draft #1323) and outreach
-- suppression-error tip (#1342). Soft contested merge: stamp last_event_at on
-- failed success fixtures for coexistence with #1341/#1666; stamp
-- provider_message_id, sent_at, and approved_at on sent success fixtures for
-- tip #1775 and coexistence with #1328/#1663/#1337/#1665. Leave bounced /
-- complained / suppressed / cancelled alone (#1342 / #1357 / tip #1783).
-- Campaign fixtures stay draft so tip activated_at tips (#1778/#1779) do not
-- fire. Message fixtures use deterministic_fallback so tip openai model tip
-- (#1782) does not fire. Migration renamed 20261209170000 → 20261210510000
-- past tip Gmail connected sender 20261210500000.

create or replace function private.enforce_outreach_message_failure_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status in ('failed', 'send_unknown')
    and nullif(btrim(new.last_error), '') is null
  then
    raise exception
      'Outreach message failure evidence is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_messages_failure_evidence
  on public.outreach_messages;
create trigger outreach_messages_failure_evidence
before insert on public.outreach_messages
for each row execute function private.enforce_outreach_message_failure_evidence();

revoke all on function private.enforce_outreach_message_failure_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_message_failure_evidence() is
  'Fail closed: outreach_messages INSERT requires a non-empty last_error when status is failed or send_unknown. Draft/sent inserts and failure UPDATEs remain permitted.';
