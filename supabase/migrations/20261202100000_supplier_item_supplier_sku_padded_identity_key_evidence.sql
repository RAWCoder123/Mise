-- supplier_items.supplier_sku must be unpadded when non-null.
--
-- On current main, public.supplier_items.supplier_sku is nullable text with no
-- shape CHECK. Leading/trailing whitespace and whitespace-only values are
-- accepted. supplier_items_operational_values_check only requires non-empty
-- supplier_name / item_name / unit. Catalog browse and barcode/SKU matching
-- (open #218 / #1105) treat supplier_sku as an exact durable vendor catalog
-- identity. Trusted direct inserts/updates, fixtures, and future writers can
-- still stamp padding and invent a durable SKU identity that no longer
-- exact-equals its trimmed twin used for catalog lookup and barcode matching.
--
-- This migration fails closed at the database boundary for every insert and
-- update path when a non-null supplier_sku retains leading/trailing
-- whitespace. Null remains a valid unset SKU identity. Length / ASCII /
-- cntrl locale pins stay with their own tips (including open #603). Feature
-- writers on #218 / capture_inventory_item_supplier_sku are not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- existing supplier_items writers. Nothing is relaxed. Orthogonal to prior
-- padded identity tips #1382–#1426 and soft additive with supplier_sku cntrl
-- locale pin #603. Does not require supplier_sku (null remains valid).

create or replace function private.enforce_supplier_item_supplier_sku_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.supplier_sku is not null
     and new.supplier_sku <> btrim(new.supplier_sku) then
    raise exception
      'Supplier item supplier SKU must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists supplier_items_supplier_sku_padded_identity_key_evidence
  on public.supplier_items;
create trigger supplier_items_supplier_sku_padded_identity_key_evidence
before insert or update on public.supplier_items
for each row execute function private.enforce_supplier_item_supplier_sku_padded_identity_key_evidence();

revoke all on function private.enforce_supplier_item_supplier_sku_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_supplier_item_supplier_sku_padded_identity_key_evidence() is
  'Fail closed: supplier_items supplier_sku must equal btrim when non-null.';

alter table public.supplier_items
  drop constraint if exists supplier_items_supplier_sku_unpadded_check;
alter table public.supplier_items
  add constraint supplier_items_supplier_sku_unpadded_check check (
    supplier_sku is null
    or supplier_sku = btrim(supplier_sku)
  ) not valid;

comment on constraint supplier_items_supplier_sku_unpadded_check
  on public.supplier_items is
  'supplier_sku must equal btrim(supplier_sku) when non-null. NOT VALID skips legacy rows.';
