-- outreach_messages.provider_message_id must be unpadded when non-null.
--
-- On current main, public.outreach_messages.provider_message_id is nullable
-- unique text with no length or trim CHECK. Leading/trailing whitespace and
-- whitespace-only values are therefore accepted. The unique constraint /
-- partial unique index on provider_message_id can invent a padded twin beside
-- an unpadded Resend-accepted row.
--
-- Hosted outreach-agent stamps providerPayload.id without btrim after a
-- successful Resend send. Outreach-webhook resolves messages with exact
-- equality (`.eq("provider_message_id", providerMessageId)`), so a padded
-- stored Resend id and a trimmed webhook id diverge. Trusted direct
-- service_role inserts/updates, fixtures, and future writers can stamp
-- padding and invent a parallel Resend message identity beside a clean send
-- row. Webhook delivery continuity and message↔event join can then miss the
-- forged twin or collide on conflict.
--
-- This migration fails closed at the database boundary for every insert and
-- update path when a non-null provider_message_id retains leading/trailing
-- whitespace. Null remains a valid draft/unsent state. Length and cntrl
-- bounds stay with the open ASCII-C locale pin (#470) when it lands. Edge
-- outreach-agent / outreach-webhook writers are not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- outreach send writers. Nothing is relaxed. Orthogonal to supplier email /
-- Square / POS padded identity tips #1382–#1402 and soft additive with
-- outreach provider_message_id locale pin #470.

create or replace function private.enforce_outreach_message_provider_message_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.provider_message_id is not null
     and new.provider_message_id <> btrim(new.provider_message_id) then
    raise exception
      'Outreach message provider message id must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_messages_provider_message_padded_identity_key_evidence
  on public.outreach_messages;
create trigger outreach_messages_provider_message_padded_identity_key_evidence
before insert or update on public.outreach_messages
for each row execute function private.enforce_outreach_message_provider_message_padded_identity_key_evidence();

revoke all on function private.enforce_outreach_message_provider_message_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_message_provider_message_padded_identity_key_evidence() is
  'Fail closed: outreach_messages provider_message_id must equal btrim when non-null.';

alter table public.outreach_messages
  drop constraint if exists outreach_messages_provider_message_id_unpadded_check;
alter table public.outreach_messages
  add constraint outreach_messages_provider_message_id_unpadded_check check (
    provider_message_id is null
    or provider_message_id = btrim(provider_message_id)
  ) not valid;

comment on constraint outreach_messages_provider_message_id_unpadded_check
  on public.outreach_messages is
  'provider_message_id must equal btrim(provider_message_id) when non-null. NOT VALID skips legacy rows.';
