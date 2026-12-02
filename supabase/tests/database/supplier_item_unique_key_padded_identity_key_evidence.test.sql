create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' supplier_item_unique_key_padded_identity_key_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(14);

create or replace function pg_temp.error_of(statement text)
returns text language plpgsql as $$
begin execute statement; return null;
exception when others then return sqlerrm;
end;
$$;

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('d1111111-1111-4111-8111-11111111111d', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-supplier-unique-key-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('d0000000-0000-4000-8000-00000000000a', 'Padded Supplier Unique Key Kitchen A', 'Cafe', 'UTC'),
  ('d0000000-0000-4000-8000-00000000000b', 'Padded Supplier Unique Key Kitchen B', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('d0000000-0000-4000-8000-00000000000a', 'd1111111-1111-4111-8111-11111111111d', 'manager', 'active'),
  ('d0000000-0000-4000-8000-00000000000b', 'd1111111-1111-4111-8111-11111111111d', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('d0000000-0000-4000-8000-00000000010a', 'd0000000-0000-4000-8000-00000000000a', 'Metro Produce', 'metro produce'),
  ('d0000000-0000-4000-8000-00000000010b', 'd0000000-0000-4000-8000-00000000000b', 'Other Produce', 'other produce');

select has_function(
  'private',
  'enforce_supplier_item_unique_key_padded_identity_key_evidence',
  'padded supplier item unique-key identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      restaurant_id, supplier_id, supplier_name, item_name, unit, estimated_unit_cost
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'd0000000-0000-4000-8000-00000000010a',
      '  Metro Produce  ',
      'Chicken Breast',
      'lb',
      4.25
    )
  $sql$),
  'Supplier item supplier name must be unpadded',
  'direct insert rejects padded supplier_name'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      restaurant_id, supplier_id, supplier_name, item_name, unit, estimated_unit_cost
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'd0000000-0000-4000-8000-00000000010a',
      'Metro Produce',
      E'\tChicken Breast\n',
      'lb',
      4.25
    )
  $sql$),
  'Supplier item item name must be unpadded',
  'direct insert rejects tab/newline-padded item_name'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      restaurant_id, supplier_id, supplier_name, item_name, unit, estimated_unit_cost
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'd0000000-0000-4000-8000-00000000010a',
      'Metro Produce',
      'Chicken Breast',
      '  lb  ',
      4.25
    )
  $sql$),
  'Supplier item unit must be unpadded',
  'direct insert rejects padded unit'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      id, restaurant_id, supplier_id, supplier_name, item_name, unit, estimated_unit_cost
    ) values (
      'd0000000-0000-4000-8000-00000000020a',
      'd0000000-0000-4000-8000-00000000000a',
      'd0000000-0000-4000-8000-00000000010a',
      'Metro Produce',
      'Chicken Breast',
      'lb',
      4.25
    )
  $sql$),
  null,
  'direct insert accepts trimmed unique-key columns'
);

select is(
  (select supplier_name from public.supplier_items
    where id = 'd0000000-0000-4000-8000-00000000020a'),
  'Metro Produce',
  'trimmed supplier_name is stored unchanged'
);

select is(
  (select item_name from public.supplier_items
    where id = 'd0000000-0000-4000-8000-00000000020a'),
  'Chicken Breast',
  'trimmed item_name is stored unchanged'
);

select is(
  (select unit from public.supplier_items
    where id = 'd0000000-0000-4000-8000-00000000020a'),
  'lb',
  'trimmed unit is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      restaurant_id, supplier_id, supplier_name, item_name, unit, estimated_unit_cost
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'd0000000-0000-4000-8000-00000000010a',
      '  Metro Produce  ',
      'Chicken Breast',
      'lb',
      4.25
    )
  $sql$),
  'Supplier item supplier name must be unpadded',
  'padded twin of an existing trimmed unique key is rejected by shape'
);

select is(
  (select count(*)::integer from public.supplier_items
    where restaurant_id = 'd0000000-0000-4000-8000-00000000000a'
      and btrim(supplier_name) = 'Metro Produce'
      and btrim(item_name) = 'Chicken Breast'
      and btrim(unit) = 'lb'),
  1,
  'only the trimmed unique-key row exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      restaurant_id, supplier_id, supplier_name, item_name, unit, estimated_unit_cost
    ) values (
      'd0000000-0000-4000-8000-00000000000b',
      'd0000000-0000-4000-8000-00000000010b',
      'Other Produce',
      'Espresso Beans',
      '   ',
      7.5
    )
  $sql$),
  'Supplier item unit must be unpadded',
  'direct insert rejects whitespace-only unit'
);

select is(
  pg_temp.error_of($sql$
    update public.supplier_items
    set supplier_name = '  Metro Produce Renamed  '
    where id = 'd0000000-0000-4000-8000-00000000020a'
  $sql$),
  'Supplier item supplier name must be unpadded',
  'direct update rejects padded supplier_name'
);

select is(
  pg_temp.error_of($sql$
    update public.supplier_items
    set item_name = '  Chicken Thigh  '
    where id = 'd0000000-0000-4000-8000-00000000020a'
  $sql$),
  'Supplier item item name must be unpadded',
  'direct update rejects padded item_name'
);

select is(
  pg_temp.error_of($sql$
    update public.supplier_items
    set unit = 'kg'
    where id = 'd0000000-0000-4000-8000-00000000020a'
  $sql$),
  null,
  'direct update accepts trimmed unit'
);

select * from finish();
rollback;
