-- activity_events.related_entity_type must be unpadded when non-null.
--
-- On current main, public.activity_events.related_entity_type is nullable text
-- with no shape CHECK. Leading/trailing whitespace and whitespace-only values
-- are accepted. Hosted private.append_activity_event (via
-- public.service_append_activity_event) stamps
-- nullif(left(trim(p_related_entity_type), 80), '') so the happy path stores a
-- trimmed related-entity type label (or null when unset / blank).
-- Trusted direct service_role / superuser inserts, fixtures, and future
-- writers can still stamp padding and invent a durable related-entity type
-- label that no longer exact-equals sibling
-- operational_issues.related_entity_type / ActivityRelatedEntityType
-- vocabulary used for audit replay and filtering.
--
-- This migration fails closed at the database boundary for every insert path
-- when a non-null related_entity_type retains leading/trailing whitespace.
-- Null remains a valid unset related-entity type. Length / ASCII / cntrl
-- locale pins stay with their own tips (including open #572 and #1200).
-- Idempotency-key padding stays with #1386. Trigger-reference padding stays
-- with #1412. Related-entity-id padding stays with #1414. Sequence-id padding
-- stays with #1415. Append RPCs are not rewritten. activity_events remains
-- append-only; this tip is BEFORE INSERT only.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE trigger. Domain
-- validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and
-- append-only mutation boundaries. Nothing is relaxed. Orthogonal to prior
-- padded identity tips #1382–#1415 (including activity_events.idempotency_key
-- #1386, activity_events.trigger_reference #1412,
-- activity_events.related_entity_id #1414, and activity_events.sequence_id
-- #1415) and soft additive with activity_events.related_entity_type cntrl
-- locale pin #572 and ASCII-C pin #1200.

create or replace function private.enforce_activity_event_related_entity_type_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.related_entity_type is not null
     and new.related_entity_type <> btrim(new.related_entity_type) then
    raise exception
      'Activity event related entity type must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists activity_events_related_entity_type_padded_identity_key_evidence
  on public.activity_events;
create trigger activity_events_related_entity_type_padded_identity_key_evidence
before insert on public.activity_events
for each row execute function private.enforce_activity_event_related_entity_type_padded_identity_key_evidence();

revoke all on function private.enforce_activity_event_related_entity_type_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_activity_event_related_entity_type_padded_identity_key_evidence() is
  'Fail closed: activity_events related_entity_type must equal btrim when non-null.';

alter table public.activity_events
  drop constraint if exists activity_events_related_entity_type_unpadded_check;
alter table public.activity_events
  add constraint activity_events_related_entity_type_unpadded_check check (
    related_entity_type is null
    or related_entity_type = btrim(related_entity_type)
  ) not valid;

comment on constraint activity_events_related_entity_type_unpadded_check
  on public.activity_events is
  'related_entity_type must equal btrim(related_entity_type) when non-null. NOT VALID skips legacy rows.';
