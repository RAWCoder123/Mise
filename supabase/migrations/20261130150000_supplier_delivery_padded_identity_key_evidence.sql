-- Supplier delivery client_delivery_id / idempotency_key must be unpadded.
--
-- Hosted `public.record_supplier_delivery` already trims `p_client_delivery_id`
-- and derives `idempotency_key` from the trimmed client id before insert. On
-- current main, every other insert path (service_role direct inserts, future
-- writers) can still stamp leading or trailing whitespace onto those identity
-- columns.
--
-- Existing length(trim(...)) CHECKs accept padded non-empty values, so the
-- unique indexes invent a parallel identity beside the trimmed RPC row and
-- replay can conflict with the hosted trim store.
--
-- This migration fails closed at the database boundary for every insert path
-- when either identity key retains leading/trailing whitespace. Blank and
-- whitespace-only values remain owned by the existing length CHECKs. Length
-- bounds stay with their own tips.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, owner/admin/manager role gates, tenant isolation,
-- RLS, grants/revokes, and delivery mutation boundaries. Nothing is relaxed.
-- Does not rewrite `record_supplier_delivery`. Orthogonal to inventory padded
-- identity #1382, restaurant-task padded identity #1383, and soft-null
-- actor/time tips.

create or replace function private.enforce_supplier_delivery_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.client_delivery_id <> btrim(new.client_delivery_id) then
    raise exception
      'Supplier delivery client delivery id must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  if new.idempotency_key <> btrim(new.idempotency_key) then
    raise exception
      'Supplier delivery idempotency key must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists supplier_deliveries_padded_identity_key_evidence
  on public.supplier_deliveries;
create trigger supplier_deliveries_padded_identity_key_evidence
before insert on public.supplier_deliveries
for each row execute function private.enforce_supplier_delivery_padded_identity_key_evidence();

revoke all on function private.enforce_supplier_delivery_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_supplier_delivery_padded_identity_key_evidence() is
  'Fail closed: supplier_deliveries client_delivery_id and idempotency_key must equal btrim.';

alter table public.supplier_deliveries
  drop constraint if exists supplier_deliveries_client_delivery_id_unpadded_check;
alter table public.supplier_deliveries
  add constraint supplier_deliveries_client_delivery_id_unpadded_check check (
    client_delivery_id = btrim(client_delivery_id)
  ) not valid;

comment on constraint supplier_deliveries_client_delivery_id_unpadded_check on public.supplier_deliveries is
  'client_delivery_id must equal btrim(client_delivery_id). NOT VALID skips legacy rows.';

alter table public.supplier_deliveries
  drop constraint if exists supplier_deliveries_idempotency_key_unpadded_check;
alter table public.supplier_deliveries
  add constraint supplier_deliveries_idempotency_key_unpadded_check check (
    idempotency_key = btrim(idempotency_key)
  ) not valid;

comment on constraint supplier_deliveries_idempotency_key_unpadded_check on public.supplier_deliveries is
  'idempotency_key must equal btrim(idempotency_key). NOT VALID skips legacy rows.';
