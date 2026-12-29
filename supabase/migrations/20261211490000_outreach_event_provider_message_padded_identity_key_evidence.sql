-- outreach_events.provider_message_id must be unpadded when non-null.
--
-- On current main, public.outreach_events.provider_message_id is nullable text
-- with no length or trim CHECK. Leading/trailing whitespace and whitespace-only
-- values are therefore accepted on every explicit insert/update path. This
-- column is not unique on outreach_events, so the invent is weaker than a
-- unique twin, but padded values still break exact-equality correlation with
-- public.outreach_messages.provider_message_id and audit continuity for the
-- Resend message identity carried on each webhook event row.
--
-- Hosted outreach-webhook persists readProviderMessageId(data) (email_id / id)
-- onto outreach_events.provider_message_id without btrim, and resolves
-- outreach_messages with exact equality on the same id. Trusted direct
-- service_role inserts/updates, fixtures, and future writers can stamp padding
-- and create an event row whose provider_message_id no longer matches the
-- trimmed message row, so later message↔event joins and operator audits miss.
--
-- This migration fails closed at the database boundary for every insert and
-- update path when a non-null provider_message_id retains leading/trailing
-- whitespace. Null remains a valid state when the webhook payload has no
-- message id. Length and cntrl bounds stay with the open ASCII-C locale pin
-- (#470) when it lands. Edge outreach-webhook / outreach-agent writers are
-- not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- outreach webhook writers. Nothing is relaxed. Orthogonal to prior outreach
-- padded identity tips #1382–#1405 and soft additive with outreach
-- provider_message_id locale pin #470. Leaves sibling outreach event columns
-- and Edge webhook writers untouched.

create or replace function private.enforce_outreach_event_provider_message_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.provider_message_id is not null
     and new.provider_message_id <> btrim(new.provider_message_id) then
    raise exception
      'Outreach event provider message id must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_events_provider_message_padded_identity_key_evidence
  on public.outreach_events;
create trigger outreach_events_provider_message_padded_identity_key_evidence
before insert or update on public.outreach_events
for each row execute function private.enforce_outreach_event_provider_message_padded_identity_key_evidence();

revoke all on function private.enforce_outreach_event_provider_message_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_event_provider_message_padded_identity_key_evidence() is
  'Fail closed: outreach_events provider_message_id must equal btrim when non-null.';

alter table public.outreach_events
  drop constraint if exists outreach_events_provider_message_id_unpadded_check;
alter table public.outreach_events
  add constraint outreach_events_provider_message_id_unpadded_check check (
    provider_message_id is null
    or provider_message_id = btrim(provider_message_id)
  ) not valid;

comment on constraint outreach_events_provider_message_id_unpadded_check
  on public.outreach_events is
  'provider_message_id must equal btrim(provider_message_id) when non-null. NOT VALID skips legacy rows.';
