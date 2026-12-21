-- Outreach message inserts that claim suppressed must carry
-- provider_message_id.
--
-- `public.outreach_messages.provider_message_id` is nullable because draft /
-- approved / sending / failed / send_unknown / cancelled rows legitimately
-- leave it null until a later send UPDATE stamps the provider identity. Soft
-- table constraints do not require provider_message_id when status =
-- 'suppressed'. Tip #1352 closes null / blank provider_message_id on sent /
-- delivered INSERT only. Tip #1353 closes null / blank provider_message_id on
-- bounced / complained INSERT only. Tips #1341 / ready #1666 / #1342 /
-- #1355 / ready #1680 close last_event_at / last_error / sent_at /
-- approved_at on suppressed INSERT paths. Provider-identity inserts for
-- suppressed remain unconstrained on current main.
--
-- A provider suppression event implies the message was previously accepted
-- for delivery and carries a durable provider message id. Hosted send stamps
-- provider_message_id together with status = 'sent'. The outreach webhook
-- finds the row by provider_message_id before UPDATEing into suppressed for
-- email.suppressed → provider_suppression, so real webhook paths always
-- retain that identity. Authenticated client DML is revoked; service_role
-- retains INSERT and can still mint suppressed claims with
-- provider_message_id null or blank after trim.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'suppressed' and provider_message_id is null/blank after
-- trim. Draft / approved / sending / sent / delivered / failed /
-- send_unknown / bounced / complained / cancelled inserts and webhook
-- UPDATEs remain allowed — there is intentionally no NOT NULL /
-- status-implies-provider-id CHECK, because a CHECK would expand beyond this
-- INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is
-- never rewritten. Nothing is relaxed.
-- Soft-seq onto tip #1775 / ready #1683 sent/delivered provider_message_id.
-- Alone-OK vs tip stacks through #1775, including provider_message_id on
-- sent/delivered (#1352 / ready #1683 / soft-seq #1775) and bounce/complaint
-- (#1353 / ready #1682 / soft-seq #1774), bounce/complaint sent_at
-- (#1350 / ready #1686 / soft-seq #1773), suppressed last_event_at
-- (#1341 / ready #1666) / last_error (#1342) / sent_at (#1355) /
-- approved_at (#1356 / ready #1680), cancelled last_error
-- (#1357 / ready #1678), failed last_error (#1326 / ready #1661), and openai
-- model_name (#1359 / ready #1679). Soft contested merge: fail fixtures stamp
-- sent_at, approved_at, last_event_at, and non-blank last_error so #1355 /
-- #1680 / #1341 / #1342 / #1666 do not shadow this tip's exact error; failed
-- leave-alone stamps last_error and last_event_at for #1326 / #1661 / #1341 /
-- #1666; cancelled leave-alone stamps last_error for #1357 / #1678; webhook
-- UPDATE sent bases stamp provider_message_id, sent_at, and approved_at for
-- #1775 / #1352 / #1328 / #1663 / #1337 / #1665. Leave cancelled / failed /
-- send_unknown alone. Leave bounced / complained without provider_message_id
-- under #1774 / #1353. Leave sent / delivered under #1775 / #1352. Leave
-- deterministic_fallback openai model_name alone under #1679.
-- Migration renamed 20261210130000 → 20261210230000 past tip
-- 20261210220000 sent/delivered provider_message_id.

create or replace function private.enforce_outreach_message_suppressed_provider_id_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status = 'suppressed'
    and nullif(btrim(new.provider_message_id), '') is null
  then
    raise exception
      'Outreach message provider message id is required for suppressed status'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_messages_suppressed_provider_id_evidence
  on public.outreach_messages;
create trigger outreach_messages_suppressed_provider_id_evidence
before insert on public.outreach_messages
for each row execute function private.enforce_outreach_message_suppressed_provider_id_evidence();

revoke all on function private.enforce_outreach_message_suppressed_provider_id_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_message_suppressed_provider_id_evidence() is
  'Fail closed: outreach_messages INSERT requires a non-empty provider_message_id when status is suppressed. Draft/failure/cancelled/bounce/complaint inserts and webhook UPDATEs remain permitted.';
