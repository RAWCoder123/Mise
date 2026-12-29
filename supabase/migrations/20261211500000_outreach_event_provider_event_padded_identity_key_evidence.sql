-- outreach_events.provider_event_id must be unpadded.
--
-- On current main, public.outreach_events.provider_event_id is NOT NULL unique
-- text with no length or trim CHECK. Leading/trailing whitespace and
-- whitespace-only values are therefore accepted on every explicit insert/update
-- path. The unique constraint on provider_event_id can invent a padded twin
-- beside an unpadded Svix webhook event id.
--
-- Hosted outreach-webhook persists the verified Svix `svix-id` header as
-- provider_event_id and treats unique violations (23505) as successful
-- replays. Trusted direct service_role inserts/updates, fixtures, and future
-- writers can stamp padding and invent a parallel webhook identity beside a
-- clean delivery-event row. Svix replay dedupe can then miss the forged twin
-- and re-apply outbound side effects under a second event identity.
--
-- This migration fails closed at the database boundary for every insert and
-- update path when provider_event_id retains leading/trailing whitespace.
-- Length and charset bounds stay with the open ASCII-C locale pin (#469)
-- when it lands. Edge outreach-webhook writers are not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- outreach webhook writers. Nothing is relaxed. Orthogonal to prior outreach
-- padded identity tips #1382–#1404 and soft additive with outreach
-- provider_event_id locale pin #469. Leaves sibling outreach event columns
-- and Edge webhook writers untouched.

create or replace function private.enforce_outreach_event_provider_event_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.provider_event_id <> btrim(new.provider_event_id) then
    raise exception
      'Outreach event provider event id must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_events_provider_event_padded_identity_key_evidence
  on public.outreach_events;
create trigger outreach_events_provider_event_padded_identity_key_evidence
before insert or update on public.outreach_events
for each row execute function private.enforce_outreach_event_provider_event_padded_identity_key_evidence();

revoke all on function private.enforce_outreach_event_provider_event_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_event_provider_event_padded_identity_key_evidence() is
  'Fail closed: outreach_events provider_event_id must equal btrim.';

alter table public.outreach_events
  drop constraint if exists outreach_events_provider_event_id_unpadded_check;
alter table public.outreach_events
  add constraint outreach_events_provider_event_id_unpadded_check check (
    provider_event_id = btrim(provider_event_id)
  ) not valid;

comment on constraint outreach_events_provider_event_id_unpadded_check
  on public.outreach_events is
  'provider_event_id must equal btrim(provider_event_id). NOT VALID skips legacy rows.';
