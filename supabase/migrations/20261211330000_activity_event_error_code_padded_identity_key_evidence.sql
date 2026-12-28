-- activity_events.error_code must be unpadded when non-null.
--
-- On current main, public.activity_events.error_code is nullable text
-- with no shape CHECK. Leading/trailing whitespace and whitespace-only values
-- are accepted. Hosted private.append_activity_event (via
-- public.service_append_activity_event) stamps
-- nullif(left(trim(p_error_code), 80), '') so the happy path stores a
-- trimmed failure label (or null when unset / blank).
-- Trusted direct service_role / superuser inserts, fixtures, and future
-- writers can still stamp padding and invent a durable failure label that
-- no longer exact-equals sibling failure labels used for audit replay,
-- filtering, and operator-facing failure classification.
--
-- This migration fails closed at the database boundary for every insert path
-- when a non-null error_code retains leading/trailing whitespace.
-- Null remains a valid unset failure label. Length / ASCII / cntrl
-- locale pins stay with their own tips (including open #575).
-- Idempotency-key padding stays with #1386. Trigger-reference padding stays
-- with #1412. Related-entity-id padding stays with #1414. Sequence-id padding
-- stays with #1415. Related-entity-type padding stays with #1416.
-- Append RPCs are not rewritten. activity_events remains
-- append-only; this tip is BEFORE INSERT only.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE trigger. Domain
-- validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and
-- append-only mutation boundaries. Nothing is relaxed. Orthogonal to prior
-- padded identity tips #1382–#1416 (including activity_events.idempotency_key
-- #1386, activity_events.trigger_reference #1412,
-- activity_events.related_entity_id #1414, activity_events.sequence_id
-- #1415, and activity_events.related_entity_type #1416) and soft additive
-- with activity_events.error_code cntrl locale pin #575.

create or replace function private.enforce_activity_event_error_code_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.error_code is not null
     and new.error_code <> btrim(new.error_code) then
    raise exception
      'Activity event error code must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists activity_events_error_code_padded_identity_key_evidence
  on public.activity_events;
create trigger activity_events_error_code_padded_identity_key_evidence
before insert on public.activity_events
for each row execute function private.enforce_activity_event_error_code_padded_identity_key_evidence();

revoke all on function private.enforce_activity_event_error_code_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_activity_event_error_code_padded_identity_key_evidence() is
  'Fail closed: activity_events error_code must equal btrim when non-null.';

alter table public.activity_events
  drop constraint if exists activity_events_error_code_unpadded_check;
alter table public.activity_events
  add constraint activity_events_error_code_unpadded_check check (
    error_code is null
    or error_code = btrim(error_code)
  ) not valid;

comment on constraint activity_events_error_code_unpadded_check
  on public.activity_events is
  'error_code must equal btrim(error_code) when non-null. NOT VALID skips legacy rows.';
