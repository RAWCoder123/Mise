-- activity_events.sequence_id must be unpadded when non-null.
--
-- On current main, public.activity_events.sequence_id is nullable text
-- with no shape CHECK. Leading/trailing whitespace and whitespace-only values
-- are accepted. Hosted private.append_activity_event (via
-- public.service_append_activity_event) stamps
-- nullif(left(trim(p_sequence_id), 240), '') so the happy path stores a
-- trimmed operational-story sequence identity (or null when unset / blank).
-- Trusted direct service_role / superuser inserts, fixtures, and future
-- writers can still stamp padding and invent a durable sequence identity
-- that no longer exact-equals sibling activity rows grouped by
-- (restaurant_id, sequence_id) for Activity History replay.
--
-- This migration fails closed at the database boundary for every insert path
-- when a non-null sequence_id retains leading/trailing whitespace. Null
-- remains a valid unset sequence identity. Length / ASCII / cntrl locale
-- pins stay with their own tips (including open #574). Idempotency-key
-- padding stays with #1386. Trigger-reference padding stays with #1412.
-- Related-entity-id padding stays with #1414. Append RPCs are not rewritten.
-- activity_events remains append-only; this tip is BEFORE INSERT only.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE trigger. Domain
-- validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and
-- append-only mutation boundaries. Nothing is relaxed. Soft-seq onto tip
-- activity related_entity_type padded evidence (20261211410000 / #1895). Soft
-- additive with tip activity_events idempotency_key (#1880), trigger_type
-- (#1883), error_code (#1887), and related_entity_type (#1895). Orthogonal to
-- prior padded identity tips #1382–#1414 (including activity_events
-- trigger_reference #1412 and related_entity_id #1414) and soft additive with
-- activity_events.sequence_id cntrl locale pin #574.

create or replace function private.enforce_activity_event_sequence_id_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.sequence_id is not null
     and new.sequence_id <> btrim(new.sequence_id) then
    raise exception
      'Activity event sequence id must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists activity_events_sequence_id_padded_identity_key_evidence
  on public.activity_events;
create trigger activity_events_sequence_id_padded_identity_key_evidence
before insert on public.activity_events
for each row execute function private.enforce_activity_event_sequence_id_padded_identity_key_evidence();

revoke all on function private.enforce_activity_event_sequence_id_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_activity_event_sequence_id_padded_identity_key_evidence() is
  'Fail closed: activity_events sequence_id must equal btrim when non-null.';

alter table public.activity_events
  drop constraint if exists activity_events_sequence_id_unpadded_check;
alter table public.activity_events
  add constraint activity_events_sequence_id_unpadded_check check (
    sequence_id is null
    or sequence_id = btrim(sequence_id)
  ) not valid;

comment on constraint activity_events_sequence_id_unpadded_check
  on public.activity_events is
  'sequence_id must equal btrim(sequence_id) when non-null. NOT VALID skips legacy rows.';
