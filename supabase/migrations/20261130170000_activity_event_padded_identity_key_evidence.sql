-- Activity-event idempotency_key must be unpadded.
--
-- Hosted `private.append_activity_event` (via
-- `public.service_append_activity_event`) already trims `p_idempotency_key`
-- before insert. On current main, every other insert path (service_role
-- direct inserts, future writers) can still stamp leading or trailing
-- whitespace onto that identity column.
--
-- Existing length(trim(...)) CHECKs accept padded non-empty values, so the
-- unique index invents a parallel identity beside the trimmed RPC row and
-- replay can conflict with the hosted trim store.
--
-- This migration fails closed at the database boundary for every insert path
-- when the identity key retains leading/trailing whitespace. Blank and
-- whitespace-only values remain owned by the existing length CHECK. Length
-- bounds stay with their own tips.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and
-- append-only mutation boundaries. Nothing is relaxed. Does not rewrite
-- `private.append_activity_event` or `public.service_append_activity_event`.
-- Orthogonal to inventory padded identity #1382, restaurant-task padded
-- identity #1383, supplier-delivery padded identity #1384, finding-decision
-- padded identity #1385, and soft-null actor/time tips.

create or replace function private.enforce_activity_event_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.idempotency_key <> btrim(new.idempotency_key) then
    raise exception
      'Activity event idempotency key must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists activity_events_padded_identity_key_evidence
  on public.activity_events;
create trigger activity_events_padded_identity_key_evidence
before insert on public.activity_events
for each row execute function private.enforce_activity_event_padded_identity_key_evidence();

revoke all on function private.enforce_activity_event_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_activity_event_padded_identity_key_evidence() is
  'Fail closed: activity_events idempotency_key must equal btrim.';

alter table public.activity_events
  drop constraint if exists activity_events_idempotency_key_unpadded_check;
alter table public.activity_events
  add constraint activity_events_idempotency_key_unpadded_check check (
    idempotency_key = btrim(idempotency_key)
  ) not valid;

comment on constraint activity_events_idempotency_key_unpadded_check
  on public.activity_events is
  'idempotency_key must equal btrim(idempotency_key). NOT VALID skips legacy rows.';
