-- Outreach message inserts that claim sent or delivered must carry
-- provider_message_id.
--
-- `public.outreach_messages.provider_message_id` is nullable because draft /
-- approved / sending / failed / send_unknown / bounced / complained /
-- suppressed / cancelled rows legitimately leave it null until a later send
-- UPDATE stamps the provider identity. Soft table constraints do not require
-- provider_message_id when status = 'sent' or 'delivered'. Tip #1328 / ready
-- #1663 closes null sent_at on sent / delivered INSERT only; tip #1337 /
-- ready #1665 closes null approved_at on sent / delivered INSERT only; tip
-- #1341 / ready #1666 closes null last_event_at on delivered (and other
-- webhook-terminal) INSERT paths. Tip #1353 / ready #1682 closes null /
-- blank provider_message_id on bounced / complained INSERT only; tip #1354 /
-- ready #1681 closes null / blank provider_message_id on suppressed INSERT
-- only. Provider-identity inserts for sent and delivered remain unconstrained
-- on current main.
--
-- A sent or delivered claim implies the provider accepted the message and
-- returned a durable message id. Hosted send stamps provider_message_id
-- together with status = 'sent' and sent_at. Webhook UPDATEs into delivered
-- preserve the prior provider id. Authenticated client DML is revoked;
-- service_role retains INSERT and can still mint sent / delivered claims
-- with provider_message_id null or blank after trim.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'sent' or 'delivered' and provider_message_id is
-- null/blank after trim. Draft / approved / sending / failed / send_unknown /
-- bounced / complained / suppressed / cancelled inserts and mark-sent
-- UPDATEs remain allowed — there is intentionally no NOT NULL /
-- status-implies-provider-id CHECK, because a CHECK would expand beyond this
-- INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is
-- never rewritten. Nothing is relaxed.
-- Soft-seq onto tip #1774 / ready #1682 bounce/complaint provider_message_id.
-- Alone-OK vs tip stacks through #1774, including bounce/complaint
-- provider_message_id (#1353 / ready #1682 / soft-seq #1774) and sent_at
-- (#1350 / ready #1686 / soft-seq #1773), suppressed provider_message_id
-- (#1354 / ready #1681), sent_at (#1328 / ready #1663), approved_at on
-- sent/delivered (#1337 / ready #1665), last_event_at (#1341 / ready
-- #1666), failed last_error (#1326 / ready #1661), cancelled last_error
-- (#1357 / ready #1678), suppressed sent_at (#1355) / approved_at
-- (#1356 / ready #1680), and openai model_name (#1359 / ready #1679). Soft
-- contested merge: fail fixtures stamp sent_at, approved_at, and (for
-- delivered) last_event_at so #1328 / #1663 / #1337 / #1665 / #1341 /
-- #1666 do not shadow this tip's exact error; failed leave-alone stamps
-- last_error and last_event_at for #1326 / #1661 / #1341 / #1666;
-- send_unknown leave-alone stamps last_error for #1326 / #1661. Leave
-- bounced / complained without provider_message_id under #1353 / #1682 /
-- soft-seq #1774 (those statuses are owned by the tip; this tip does not
-- assert them). Leave suppressed without provider_message_id under #1354 /
-- #1681. Leave deterministic_fallback openai model_name alone under #1679.
-- UPDATE escapes remain allowed (INSERT-only).
-- Migration renamed 20261210150000 → 20261210220000 past tip
-- 20261210210000 bounce/complaint provider_message_id.

create or replace function private.enforce_outreach_message_provider_id_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status in ('sent', 'delivered')
    and nullif(btrim(new.provider_message_id), '') is null
  then
    raise exception
      'Outreach message provider message id is required for sent or delivered status'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_messages_provider_id_evidence
  on public.outreach_messages;
create trigger outreach_messages_provider_id_evidence
before insert on public.outreach_messages
for each row execute function private.enforce_outreach_message_provider_id_evidence();

revoke all on function private.enforce_outreach_message_provider_id_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_message_provider_id_evidence() is
  'Fail closed: outreach_messages INSERT requires a non-empty provider_message_id when status is sent or delivered. Draft/failure/cancelled/suppression inserts and mark-sent UPDATEs remain permitted.';
