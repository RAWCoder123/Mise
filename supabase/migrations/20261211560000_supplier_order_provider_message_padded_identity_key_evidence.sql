-- supplier_orders.provider_message_id must be unpadded when non-null.
--
-- On current main, public.supplier_orders.provider_message_id is nullable and
-- bounded only by length(...) between 1 and 512 (no trim). That CHECK accepts
-- whitespace-only values and does not require trim-equality. The partial unique
-- index on (restaurant_id, email_provider, provider_message_id) where
-- provider_message_id is not null therefore accepts a padded twin beside an
-- unpadded row.
--
-- Hosted Gmail finalize validates length and control characters but does not
-- btrim before UPDATE. The Edge send path passes provider message ids through
-- without trim. Trusted direct service_role inserts/updates, fixtures, and
-- future writers can still stamp leading/trailing spaces and invent a parallel
-- provider-message identity. Idempotent already-sent replay and
-- restaurant-scoped duplicate-send protection that key exact
-- provider_message_id can then miss the forged twin or collide on conflict.
--
-- This migration fails closed at the database boundary for every insert and
-- update path when a non-null provider_message_id retains leading/trailing
-- whitespace. Null remains a valid draft/unsent state. Length and cntrl bounds
-- stay with the existing CHECK; ASCII-C reattachments stay with their own tips
-- (#445). Finalize / claim RPCs are not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- Gmail send writers. Nothing is relaxed. Orthogonal to POS sale / inventory
-- padded identity tips #1382–#1398 and soft additive with provider_message_id
-- ASCII-C pin #445. Soft additive follow-up: private.supplier_email_deliveries
-- provider_message_id (same finalize stamp, separate unique index).

create or replace function private.enforce_supplier_order_provider_message_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.provider_message_id is not null
     and new.provider_message_id <> btrim(new.provider_message_id) then
    raise exception
      'Supplier order provider message id must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists supplier_orders_provider_message_padded_identity_key_evidence
  on public.supplier_orders;
create trigger supplier_orders_provider_message_padded_identity_key_evidence
before insert or update on public.supplier_orders
for each row execute function private.enforce_supplier_order_provider_message_padded_identity_key_evidence();

revoke all on function private.enforce_supplier_order_provider_message_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_supplier_order_provider_message_padded_identity_key_evidence() is
  'Fail closed: supplier_orders provider_message_id must equal btrim when non-null.';

alter table public.supplier_orders
  drop constraint if exists supplier_orders_provider_message_id_unpadded_check;
alter table public.supplier_orders
  add constraint supplier_orders_provider_message_id_unpadded_check check (
    provider_message_id is null
    or provider_message_id = btrim(provider_message_id)
  ) not valid;

comment on constraint supplier_orders_provider_message_id_unpadded_check
  on public.supplier_orders is
  'provider_message_id must equal btrim(provider_message_id) when non-null. NOT VALID skips legacy rows.';
