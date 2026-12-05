-- Inventory ledger client_event_id / idempotency_key must be unpadded.
--
-- Hosted `public.record_inventory_event` already trims both identity keys
-- before insert. On current main, every other insert path (direct service
-- inserts, count-session approval, future writers) can still stamp leading or
-- trailing whitespace onto the append-only ledger.
--
-- Existing length(trim(...)) CHECKs accept padded non-empty values, so the
-- unique indexes invent a parallel identity beside the trimmed RPC row and
-- outbox replay can conflict with the hosted trim store.
--
-- This migration fails closed at the database boundary for every insert path
-- when either identity key retains leading/trailing whitespace. Blank and
-- whitespace-only values remain owned by the existing length CHECKs. Length
-- bounds stay with their own tips.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain acceptInventoryEvent mirrors the same rejection reasons.
--
-- Preserves authentication, owner/admin/manager role gates, tenant isolation,
-- RLS, grants/revokes, and append-only behavior. Nothing is relaxed.
-- Does not rewrite `record_inventory_event`. Orthogonal to source/reason
-- slug tips, source_reference shape, evidence length bounds, and ASCII-C
-- operator-path pins.

create or replace function private.enforce_inventory_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.client_event_id <> btrim(new.client_event_id) then
    raise exception
      'Inventory event client event id must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  if new.idempotency_key <> btrim(new.idempotency_key) then
    raise exception
      'Inventory event idempotency key must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists inventory_events_padded_identity_key_evidence
  on public.inventory_events;
create trigger inventory_events_padded_identity_key_evidence
before insert on public.inventory_events
for each row execute function private.enforce_inventory_padded_identity_key_evidence();

revoke all on function private.enforce_inventory_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_inventory_padded_identity_key_evidence() is
  'Fail closed: inventory_events client_event_id and idempotency_key must equal btrim.';

alter table public.inventory_events
  drop constraint if exists inventory_events_client_event_id_unpadded_check;
alter table public.inventory_events
  add constraint inventory_events_client_event_id_unpadded_check check (
    client_event_id = btrim(client_event_id)
  ) not valid;

comment on constraint inventory_events_client_event_id_unpadded_check on public.inventory_events is
  'client_event_id must equal btrim(client_event_id). NOT VALID skips legacy rows.';

alter table public.inventory_events
  drop constraint if exists inventory_events_idempotency_key_unpadded_check;
alter table public.inventory_events
  add constraint inventory_events_idempotency_key_unpadded_check check (
    idempotency_key = btrim(idempotency_key)
  ) not valid;

comment on constraint inventory_events_idempotency_key_unpadded_check on public.inventory_events is
  'idempotency_key must equal btrim(idempotency_key). NOT VALID skips legacy rows.';
