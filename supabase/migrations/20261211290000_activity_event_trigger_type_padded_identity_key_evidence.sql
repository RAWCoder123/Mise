-- activity_events.trigger_type must be unpadded.
--
-- On current main, public.activity_events.trigger_type is NOT NULL text
-- bounded only by length(trim(...)) between 1 and 120. That CHECK accepts
-- leading/trailing whitespace around an otherwise valid trigger type. Hosted
-- private.append_activity_event (via public.service_append_activity_event)
-- stamps left(trim(p_trigger_type), 120) so the happy path stores a trimmed
-- correlational trigger class. Trusted direct service_role / superuser
-- inserts, fixtures, and future writers can still stamp padding and invent a
-- durable trigger identity that no longer exact-equals sibling
-- mise_actions.trigger_type / operating-plan correlation used for audit
-- replay and filtering.
--
-- This migration fails closed at the database boundary for every insert path
-- when trigger_type retains leading/trailing whitespace. Blank /
-- short-after-trim values remain owned by the existing length CHECK. Length /
-- ASCII / cntrl locale pins stay with their own tips (including open #568 and
-- #1201). Idempotency-key and trigger_reference padding stay with #1386 /
-- #1412. Append RPCs are not rewritten. activity_events remains append-only;
-- this tip is BEFORE INSERT only.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and
-- append-only mutation boundaries. Nothing is relaxed. Orthogonal to prior
-- padded identity tips #1382–#1422 (including activity_events.idempotency_key
-- #1386 and trigger_reference #1412) and soft additive with
-- activity_events.trigger_type cntrl locale pin #568 and ASCII-C pin #1201.

create or replace function private.enforce_activity_event_trigger_type_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.trigger_type <> btrim(new.trigger_type) then
    raise exception
      'Activity event trigger type must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists activity_events_trigger_type_padded_identity_key_evidence
  on public.activity_events;
create trigger activity_events_trigger_type_padded_identity_key_evidence
before insert on public.activity_events
for each row execute function private.enforce_activity_event_trigger_type_padded_identity_key_evidence();

revoke all on function private.enforce_activity_event_trigger_type_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_activity_event_trigger_type_padded_identity_key_evidence() is
  'Fail closed: activity_events trigger_type must equal btrim.';

alter table public.activity_events
  drop constraint if exists activity_events_trigger_type_unpadded_check;
alter table public.activity_events
  add constraint activity_events_trigger_type_unpadded_check check (
    trigger_type = btrim(trigger_type)
  ) not valid;

comment on constraint activity_events_trigger_type_unpadded_check
  on public.activity_events is
  'trigger_type must equal btrim(trigger_type). NOT VALID skips legacy rows.';
