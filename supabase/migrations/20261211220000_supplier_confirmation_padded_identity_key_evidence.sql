-- Supplier-order-confirmation idempotency_key must be unpadded.
--
-- Hosted private.service_record_supplier_confirmation already trims
-- p_idempotency_key before insert (left(trim(...), 240)). On current main,
-- every other insert path (service_role direct inserts, future writers) can
-- still stamp leading or trailing whitespace onto that identity column.
--
-- Existing length(trim(...)) CHECKs accept padded non-empty values, so the
-- unique index invents a parallel identity beside the unpadded hosted row and
-- replay can conflict with the hosted store.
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
-- service_record_supplier_confirmation. Orthogonal to action-outcome padded
-- identity #1388, mise-action padded identity #1387, inventory padded identity
-- #1382, restaurant-task padded identity #1383, supplier-delivery padded
-- identity #1384, finding-decision padded identity #1385, activity-event
-- padded identity #1386, and soft-null actor/time tips.

create or replace function private.enforce_supplier_confirmation_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.idempotency_key <> btrim(new.idempotency_key) then
    raise exception
      'Supplier confirmation idempotency key must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists supplier_order_confirmations_padded_identity_key_evidence
  on public.supplier_order_confirmations;
create trigger supplier_order_confirmations_padded_identity_key_evidence
before insert on public.supplier_order_confirmations
for each row execute function private.enforce_supplier_confirmation_padded_identity_key_evidence();

revoke all on function private.enforce_supplier_confirmation_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_supplier_confirmation_padded_identity_key_evidence() is
  'Fail closed: supplier_order_confirmations idempotency_key must equal btrim.';

alter table public.supplier_order_confirmations
  drop constraint if exists supplier_order_confirmations_idempotency_key_unpadded_check;
alter table public.supplier_order_confirmations
  add constraint supplier_order_confirmations_idempotency_key_unpadded_check check (
    idempotency_key = btrim(idempotency_key)
  ) not valid;

comment on constraint supplier_order_confirmations_idempotency_key_unpadded_check
  on public.supplier_order_confirmations is
  'idempotency_key must equal btrim(idempotency_key). NOT VALID skips legacy rows.';
