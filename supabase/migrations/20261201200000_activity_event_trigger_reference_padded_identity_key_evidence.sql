-- activity_events.trigger_reference must be unpadded when non-null.
--
-- On current main, public.activity_events.trigger_reference is nullable text
-- with no shape CHECK. Leading/trailing whitespace and whitespace-only values
-- are accepted. Hosted private.append_activity_event (via
-- public.service_append_activity_event) stamps
-- nullif(left(trim(p_trigger_reference), 240), '') so the happy path stores a
-- trimmed correlational trigger identity (or null when unset / blank). Trusted
-- direct service_role / superuser inserts, fixtures, and future writers can
-- still stamp padding and invent a durable trigger identity that no longer
-- exact-equals the provider event / sibling mise_actions.trigger_reference /
-- operating-plan correlation used for audit replay.
--
-- This migration fails closed at the database boundary for every insert path
-- when a non-null trigger_reference retains leading/trailing whitespace. Null
-- remains a valid unset trigger identity. Length / ASCII / cntrl locale pins
-- stay with their own tips (including open #571 and #1197). Idempotency-key
-- padding stays with #1386. Append RPCs are not rewritten. activity_events
-- remains append-only; this tip is BEFORE INSERT only.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE trigger. Domain
-- validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and
-- append-only mutation boundaries. Nothing is relaxed. Orthogonal to prior
-- padded identity tips #1382–#1411 (including activity_events.idempotency_key
-- #1386 and mise_actions.trigger_reference #1410) and soft additive with
-- activity_events.trigger_reference cntrl locale pin #571 and ASCII-C pin
-- #1197.

create or replace function private.enforce_activity_event_trigger_reference_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.trigger_reference is not null
     and new.trigger_reference <> btrim(new.trigger_reference) then
    raise exception
      'Activity event trigger reference must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists activity_events_trigger_reference_padded_identity_key_evidence
  on public.activity_events;
create trigger activity_events_trigger_reference_padded_identity_key_evidence
before insert on public.activity_events
for each row execute function private.enforce_activity_event_trigger_reference_padded_identity_key_evidence();

revoke all on function private.enforce_activity_event_trigger_reference_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_activity_event_trigger_reference_padded_identity_key_evidence() is
  'Fail closed: activity_events trigger_reference must equal btrim when non-null.';

alter table public.activity_events
  drop constraint if exists activity_events_trigger_reference_unpadded_check;
alter table public.activity_events
  add constraint activity_events_trigger_reference_unpadded_check check (
    trigger_reference is null
    or trigger_reference = btrim(trigger_reference)
  ) not valid;

comment on constraint activity_events_trigger_reference_unpadded_check
  on public.activity_events is
  'trigger_reference must equal btrim(trigger_reference) when non-null. NOT VALID skips legacy rows.';
