-- Outreach message inserts that claim openai generation must carry model_name.
--
-- `public.outreach_messages.model_name` is nullable because
-- deterministic_fallback drafts legitimately leave it null. Soft table
-- constraints do not require model_name when generation_provider claims
-- openai. The hosted outreach-agent writer stamps the configured OpenAI model
-- whenever provider is openai, but any INSERT that reaches the table can still
-- mint generation_provider = 'openai' with model_name null or blank after trim.
--
-- Authenticated client DML is revoked; service_role retains INSERT and can
-- still mint unexplained OpenAI attributions directly. Deterministic fallback
-- writers INSERT generation_provider = 'deterministic_fallback' with
-- model_name null by design.
--
-- This migration fails closed at the database boundary for every INSERT when
-- generation_provider is already 'openai' and model_name is null/blank after
-- trim. Deterministic_fallback inserts and model_name UPDATEs remain allowed —
-- there is intentionally no NOT NULL / provider-implies-model CHECK, because a
-- CHECK would block legitimate deterministic_fallback rows.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent writers. History is never rewritten. Nothing
-- is relaxed.
-- Alone-OK vs tip stacks through #1678. Soft contested merge: stamp
-- provider_message_id, sent_at, and approved_at on sent leave-alone for
-- #1352/#1328/#1663/#1337/#1665. Leave failed/send_unknown under #1326/#1661;
-- leave bounced/complained/suppressed under #1342; leave cancelled last_error
-- under #1357/#1678. Leave deterministic_fallback alone (intentionally null
-- model_name). Ready re-cut of draft #1359. Soft-seq forward-dated past tip
-- 20261210260000 outreach campaign paused activated_at evidence
-- (and alone 20261210110000 / cancelled last_error 20261210100000).

create or replace function private.enforce_outreach_message_openai_model_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.generation_provider = 'openai'
    and nullif(btrim(new.model_name), '') is null
  then
    raise exception
      'Outreach message OpenAI model evidence is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_messages_openai_model_evidence
  on public.outreach_messages;
create trigger outreach_messages_openai_model_evidence
before insert on public.outreach_messages
for each row execute function private.enforce_outreach_message_openai_model_evidence();

revoke all on function private.enforce_outreach_message_openai_model_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_message_openai_model_evidence() is
  'Fail closed: outreach_messages INSERT requires a non-empty model_name when generation_provider is openai. Deterministic_fallback inserts and model_name UPDATEs remain permitted.';
