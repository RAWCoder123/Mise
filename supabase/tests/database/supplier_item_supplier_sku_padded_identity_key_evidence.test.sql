create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' supplier_item_supplier_sku_padded_identity_key_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(11);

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
  ('c1111111-1111-4111-8111-11111111111c', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-supplier-sku-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('c0000000-0000-4000-8000-00000000000a', 'Padded Supplier SKU Kitchen A', 'Cafe', 'UTC'),
  ('c0000000-0000-4000-8000-00000000000b', 'Padded Supplier SKU Kitchen B', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('c0000000-0000-4000-8000-00000000000a', 'c1111111-1111-4111-8111-11111111111c', 'manager', 'active'),
  ('c0000000-0000-4000-8000-00000000000b', 'c1111111-1111-4111-8111-11111111111c', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('c0000000-0000-4000-8000-00000000010a', 'c0000000-0000-4000-8000-00000000000a', 'Metro Produce', 'metro produce'),
  ('c0000000-0000-4000-8000-00000000010b', 'c0000000-0000-4000-8000-00000000000b', 'Other Produce', 'other produce');

select has_function(
  'private',
  'enforce_supplier_item_supplier_sku_padded_identity_key_evidence',
  'padded supplier item supplier_sku identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      restaurant_id, supplier_id, supplier_name, supplier_sku, item_name, unit, estimated_unit_cost
    ) values (
      'c0000000-0000-4000-8000-00000000000a',
      'c0000000-0000-4000-8000-00000000010a',
      'Metro Produce',
      '  SKU-CHICKEN-40LB  ',
      'Chicken Breast',
      'lb',
      4.25
    )
  $sql$),
  'Supplier item supplier SKU must be unpadded',
  'direct insert rejects padded supplier_sku'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      restaurant_id, supplier_id, supplier_name, supplier_sku, item_name, unit, estimated_unit_cost
    ) values (
      'c0000000-0000-4000-8000-00000000000a',
      'c0000000-0000-4000-8000-00000000010a',
      'Metro Produce',
      E'\tSKU-CHICKEN-40LB\n',
      'Chicken Breast',
      'lb',
      4.25
    )
  $sql$),
  'Supplier item supplier SKU must be unpadded',
  'direct insert rejects tab/newline-padded supplier_sku'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      id, restaurant_id, supplier_id, supplier_name, supplier_sku, item_name, unit, estimated_unit_cost
    ) values (
      'c0000000-0000-4000-8000-00000000020a',
      'c0000000-0000-4000-8000-00000000000a',
      'c0000000-0000-4000-8000-00000000010a',
      'Metro Produce',
      'SKU-CHICKEN-40LB',
      'Chicken Breast',
      'lb',
      4.25
    )
  $sql$),
  null,
  'direct insert accepts trimmed supplier_sku'
);

select is(
  (select supplier_sku from public.supplier_items
    where id = 'c0000000-0000-4000-8000-00000000020a'),
  'SKU-CHICKEN-40LB',
  'trimmed supplier_sku is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      id, restaurant_id, supplier_id, supplier_name, supplier_sku, item_name, unit, estimated_unit_cost
    ) values (
      'c0000000-0000-4000-8000-00000000020b',
      'c0000000-0000-4000-8000-00000000000a',
      'c0000000-0000-4000-8000-00000000010a',
      'Metro Produce',
      null,
      'Bell Peppers',
      'lb',
      2.35
    )
  $sql$),
  null,
  'direct insert accepts null supplier_sku'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      restaurant_id, supplier_id, supplier_name, supplier_sku, item_name, unit, estimated_unit_cost
    ) values (
      'c0000000-0000-4000-8000-00000000000b',
      'c0000000-0000-4000-8000-00000000010b',
      'Other Produce',
      '  SKU-CHICKEN-40LB  ',
      'Chicken Breast',
      'lb',
      4.25
    )
  $sql$),
  'Supplier item supplier SKU must be unpadded',
  'padded twin of an existing trimmed supplier_sku is rejected by shape'
);

select is(
  (select count(*)::integer from public.supplier_items
    where btrim(coalesce(supplier_sku, '')) = 'SKU-CHICKEN-40LB'),
  1,
  'only the trimmed supplier_sku exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      restaurant_id, supplier_id, supplier_name, supplier_sku, item_name, unit, estimated_unit_cost
    ) values (
      'c0000000-0000-4000-8000-00000000000b',
      'c0000000-0000-4000-8000-00000000010b',
      'Other Produce',
      '   ',
      'Espresso Beans',
      'lb',
      7.5
    )
  $sql$),
  'Supplier item supplier SKU must be unpadded',
  'direct insert rejects whitespace-only supplier_sku'
);

select is(
  pg_temp.error_of($sql$
    update public.supplier_items
    set supplier_sku = '  SKU-PEPPER-CASE  '
    where id = 'c0000000-0000-4000-8000-00000000020b'
  $sql$),
  'Supplier item supplier SKU must be unpadded',
  'direct update rejects padded supplier_sku'
);

select is(
  pg_temp.error_of($sql$
    update public.supplier_items
    set supplier_sku = 'SKU-PEPPER-CASE'
    where id = 'c0000000-0000-4000-8000-00000000020b'
  $sql$),
  null,
  'direct update accepts trimmed supplier_sku'
);

select * from finish();
rollback;
