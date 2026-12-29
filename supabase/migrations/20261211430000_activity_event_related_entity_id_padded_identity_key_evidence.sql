-- activity_events.related_entity_id must be unpadded when non-null.
--
-- On current main, public.activity_events.related_entity_id is nullable text
-- with no shape CHECK. Leading/trailing whitespace and whitespace-only values
-- are accepted. Hosted private.append_activity_event (via
-- public.service_append_activity_event) stamps
-- nullif(left(trim(p_related_entity_id), 240), '') so the happy path stores a
-- trimmed correlational related-entity identity (or null when unset / blank).
-- Trusted direct service_role / superuser inserts, fixtures, and future
-- writers can still stamp padding and invent a durable related-entity identity
-- that no longer exact-equals the sibling operational_issues.related_entity_id
-- / restaurant_tasks / mise_actions correlation used for audit replay.
--
-- This migration fails closed at the database boundary for every insert path
-- when a non-null related_entity_id retains leading/trailing whitespace. Null
-- remains a valid unset related-entity identity. Length / ASCII / cntrl locale
-- pins stay with their own tips (including open #573 and #1198). Idempotency-key
-- padding stays with #1386. Trigger-reference padding stays with #1412. Append
-- RPCs are not rewritten. activity_events remains append-only; this tip is
-- BEFORE INSERT only.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE trigger. Domain
-- validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and
-- append-only mutation boundaries. Nothing is relaxed. Soft-seq onto tip
-- activity sequence_id padded evidence (20261211420000 / #1896). Soft
-- additive with tip activity_events idempotency_key (#1880), trigger_type
-- (#1883), error_code (#1887), related_entity_type (#1895), and sequence_id
-- (#1896). Orthogonal to prior padded identity tips #1382–#1415 (including
-- activity_events trigger_reference #1412 and sequence_id #1415) and soft
-- additive with activity_events.related_entity_id cntrl locale pin #573 and
-- ASCII-C pin #1198.

create or replace function private.enforce_activity_event_related_entity_id_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.related_entity_id is not null
     and new.related_entity_id <> btrim(new.related_entity_id) then
    raise exception
      'Activity event related entity id must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists activity_events_related_entity_id_padded_identity_key_evidence
  on public.activity_events;
create trigger activity_events_related_entity_id_padded_identity_key_evidence
before insert on public.activity_events
for each row execute function private.enforce_activity_event_related_entity_id_padded_identity_key_evidence();

revoke all on function private.enforce_activity_event_related_entity_id_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_activity_event_related_entity_id_padded_identity_key_evidence() is
  'Fail closed: activity_events related_entity_id must equal btrim when non-null.';

alter table public.activity_events
  drop constraint if exists activity_events_related_entity_id_unpadded_check;
alter table public.activity_events
  add constraint activity_events_related_entity_id_unpadded_check check (
    related_entity_id is null
    or related_entity_id = btrim(related_entity_id)
  ) not valid;

comment on constraint activity_events_related_entity_id_unpadded_check
  on public.activity_events is
  'related_entity_id must equal btrim(related_entity_id) when non-null. NOT VALID skips legacy rows.';
