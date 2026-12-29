-- Outreach message inserts that claim bounced or complained must carry sent_at.
--
-- `public.outreach_messages.sent_at` is nullable because draft / approved /
-- sending / failed / send_unknown / cancelled / suppressed rows legitimately
-- leave it null until a later send UPDATE stamps the timestamp. Soft table
-- constraints only require approved_at when status = 'approved'. Tip #1328 /
-- ready #1663 closes null sent_at on sent / delivered INSERT only. Tip #1355
-- closes null sent_at on suppressed INSERT only. Tips #1341 / ready #1666 /
-- #1342 / #1351 / #1353 / ready #1682 close null last_event_at / blank
-- last_error / null approved_at / null-or-blank provider_message_id on
-- bounce / complaint INSERT paths. Send-time inserts for bounce and
-- complaint remain unconstrained on current main.
--
-- A bounce or spam complaint from the provider implies the message was
-- previously accepted for delivery. Hosted send UPDATEs stamp sent_at before
-- any later webhook UPDATE into bounced / complained (which preserves the
-- prior send timestamp). Authenticated client DML is revoked; service_role
-- retains INSERT and can still mint bounced / complained claims with sent_at
-- null.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'bounced' or 'complained' and sent_at is null. Draft /
-- approved / sending / sent / delivered / failed / send_unknown / cancelled /
-- suppressed inserts and webhook UPDATEs remain allowed — there is
-- intentionally no NOT NULL / status-implies-timestamp CHECK, because a CHECK
-- would expand beyond this INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is
-- never rewritten. Nothing is relaxed.
-- Alone-OK vs tip stacks through #1685, including outreach message sent_at on
-- sent/delivered (#1328 / ready #1663) and suppressed (#1355),
-- provider_message_id on bounce/complaint (#1353 / ready #1682) and
-- sent/delivered (#1352 / ready #1683) and suppressed (#1354 / ready #1681),
-- last_event_at (#1341 / ready #1666), last_error (#1342), bounce/complaint
-- approved_at (#1351), cancelled last_error (#1357 / ready #1678),
-- suppressed approved_at (#1356 / ready #1680), openai model_name (#1359 /
-- ready #1679), and campaign activated_at tips (#1684 / ready #1685). Soft
-- contested merge: fail fixtures stamp provider_message_id, approved_at,
-- last_event_at, and non-blank last_error so #1682 / #1351 / #1341 / #1342 /
-- #1666 do not shadow this tip's exact error; suppressed leave-alone stamps
-- provider_message_id, sent_at, approved_at, last_error, and last_event_at
-- for #1681 / #1355 / #1680 / #1341 / #1342 / #1666; cancelled leave-alone
-- stamps last_error for #1357 / #1678; webhook UPDATE sent bases stamp
-- provider_message_id, sent_at, and approved_at for #1352 / #1328 / #1663 /
-- #1337 / #1665. Leave suppressed alone under this tip's own sent_at
-- boundary once sibling stamps are present. Leave deterministic_fallback
-- openai model_name alone under #1679.

create or replace function private.enforce_outreach_message_bounce_sent_at_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status in ('bounced', 'complained')
    and new.sent_at is null
  then
    raise exception
      'Outreach message send time is required for bounce or complaint status'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_messages_bounce_sent_at_evidence
  on public.outreach_messages;
create trigger outreach_messages_bounce_sent_at_evidence
before insert on public.outreach_messages
for each row execute function private.enforce_outreach_message_bounce_sent_at_evidence();

revoke all on function private.enforce_outreach_message_bounce_sent_at_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_message_bounce_sent_at_evidence() is
  'Fail closed: outreach_messages INSERT requires a non-null sent_at when status is bounced or complained. Draft/failure/cancelled/suppressed inserts and webhook UPDATEs remain permitted.';
