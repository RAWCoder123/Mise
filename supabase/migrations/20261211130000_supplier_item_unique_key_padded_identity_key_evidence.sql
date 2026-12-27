-- supplier_items unique-key columns must be unpadded.
--
-- On current main, public.supplier_items.supplier_name, item_name, and unit
-- participate in unique (restaurant_id, supplier_name, item_name, unit).
-- supplier_items_operational_values_check only requires length(trim(...)) > 0
-- for those three columns, so leading/trailing whitespace around non-empty
-- content is accepted. Trusted direct inserts/updates, fixtures, and future
-- writers can still stamp padded twins that exact-differ from their trimmed
-- logical catalog identity and bypass the unique constraint while remaining
-- operationally non-empty.
--
-- This migration fails closed at the database boundary for every insert and
-- update path when any of the three unique-key columns retains
-- leading/trailing whitespace. All three columns are NOT NULL. Length /
-- ASCII / cntrl locale pins and nullable supplier_sku padding stay with their
-- own tips (including open #605 and #1427). Existing supplier catalog writers
-- are not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- existing supplier_items writers. Nothing is relaxed. Orthogonal to prior
-- padded identity tips #1382–#1427 and soft additive with pack_size cntrl
-- locale pin #605 and supplier_sku tip #1427.

create or replace function private.enforce_supplier_item_unique_key_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.supplier_name <> btrim(new.supplier_name) then
    raise exception
      'Supplier item supplier name must be unpadded'
      using errcode = '22023';
  end if;

  if new.item_name <> btrim(new.item_name) then
    raise exception
      'Supplier item item name must be unpadded'
      using errcode = '22023';
  end if;

  if new.unit <> btrim(new.unit) then
    raise exception
      'Supplier item unit must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists supplier_items_unique_key_padded_identity_key_evidence
  on public.supplier_items;
create trigger supplier_items_unique_key_padded_identity_key_evidence
before insert or update on public.supplier_items
for each row execute function private.enforce_supplier_item_unique_key_padded_identity_key_evidence();

revoke all on function private.enforce_supplier_item_unique_key_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_supplier_item_unique_key_padded_identity_key_evidence() is
  'Fail closed: supplier_items supplier_name, item_name, and unit must equal btrim.';

alter table public.supplier_items
  drop constraint if exists supplier_items_supplier_name_unpadded_check;
alter table public.supplier_items
  add constraint supplier_items_supplier_name_unpadded_check check (
    supplier_name = btrim(supplier_name)
  ) not valid;

comment on constraint supplier_items_supplier_name_unpadded_check
  on public.supplier_items is
  'supplier_name must equal btrim(supplier_name). NOT VALID skips legacy rows.';

alter table public.supplier_items
  drop constraint if exists supplier_items_item_name_unpadded_check;
alter table public.supplier_items
  add constraint supplier_items_item_name_unpadded_check check (
    item_name = btrim(item_name)
  ) not valid;

comment on constraint supplier_items_item_name_unpadded_check
  on public.supplier_items is
  'item_name must equal btrim(item_name). NOT VALID skips legacy rows.';

alter table public.supplier_items
  drop constraint if exists supplier_items_unit_unpadded_check;
alter table public.supplier_items
  add constraint supplier_items_unit_unpadded_check check (
    unit = btrim(unit)
  ) not valid;

comment on constraint supplier_items_unit_unpadded_check
  on public.supplier_items is
  'unit must equal btrim(unit). NOT VALID skips legacy rows.';
