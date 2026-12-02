-- supplier_order_confirmations.confirmation_reference must be unpadded when
-- non-null.
--
-- On current main, public.supplier_order_confirmations.confirmation_reference
-- is nullable text with no shape CHECK. Leading/trailing whitespace and
-- whitespace-only values are accepted. Hosted
-- private.service_record_supplier_confirmation already stores
-- nullif(left(trim(p_confirmation_reference), 512), ''), so the happy path
-- stores a trimmed vendor confirmation reference (or null). Trusted direct
-- service_role / superuser inserts, fixtures, and future writers can still
-- stamp padding and invent a durable confirmation reference that no longer
-- exact-equals sibling confirmation / activity correlation used for audit
-- replay and filtering.
--
-- This migration fails closed at the database boundary for every insert path
-- when a non-null confirmation_reference retains leading/trailing whitespace.
-- Null remains a valid unset confirmation reference. Length / ASCII / cntrl
-- locale pins stay with their own tips (including open #604). Idempotency-key
-- padding stays with #1389. The record RPC is not rewritten.
-- supplier_order_confirmations remains append-oriented; this tip is BEFORE
-- INSERT only for the confirmation_reference identity column.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and
-- mutation boundaries. Nothing is relaxed. Orthogonal to prior padded
-- identity tips #1382–#1424 (including supplier_order_confirmations
-- idempotency_key #1389) and soft additive with confirmation_reference cntrl
-- locale pin #604. Does not require confirmation_reference (null remains
-- valid).

create or replace function private.enforce_supplier_confirmation_reference_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.confirmation_reference is not null
     and new.confirmation_reference <> btrim(new.confirmation_reference) then
    raise exception
      'Supplier confirmation reference must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists supplier_order_confirmations_confirmation_reference_padded_identity_key_evidence
  on public.supplier_order_confirmations;
create trigger supplier_order_confirmations_confirmation_reference_padded_identity_key_evidence
before insert on public.supplier_order_confirmations
for each row execute function private.enforce_supplier_confirmation_reference_padded_identity_key_evidence();

revoke all on function private.enforce_supplier_confirmation_reference_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_supplier_confirmation_reference_padded_identity_key_evidence() is
  'Fail closed: supplier_order_confirmations confirmation_reference must equal btrim when non-null.';

alter table public.supplier_order_confirmations
  drop constraint if exists supplier_order_confirmations_confirmation_reference_unpadded_check;
alter table public.supplier_order_confirmations
  add constraint supplier_order_confirmations_confirmation_reference_unpadded_check check (
    confirmation_reference is null
    or confirmation_reference = btrim(confirmation_reference)
  ) not valid;

comment on constraint supplier_order_confirmations_confirmation_reference_unpadded_check
  on public.supplier_order_confirmations is
  'confirmation_reference must equal btrim(confirmation_reference) when non-null. NOT VALID skips legacy rows.';
