create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' pos_sale_padded_identity_key_evidence.test.sql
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
  ('b1111111-1111-4111-8111-11111111111f', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-pos-sale-identity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('b0000000-0000-4000-8000-00000000000f', 'Padded POS Sale Identity Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('b0000000-0000-4000-8000-00000000000f', 'b1111111-1111-4111-8111-11111111111f', 'manager', 'active');

select has_function(
  'private',
  'enforce_pos_sale_padded_identity_key_evidence',
  'padded POS sale identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_sales (
      id, restaurant_id, sale_date, item_name, category, quantity_sold,
      gross_sales, net_sales, source_pos, source_record_id,
      provider_location_id, provider_catalog_item_id, provider_variation_id
    ) values (
      'b0000000-0000-4000-8000-000000000501',
      'b0000000-0000-4000-8000-00000000000f',
      '2026-12-01',
      'Padded Location Reject',
      'Square',
      1, 12, 12,
      'Square',
      'padded-location-reject',
      '  LXXXXPADDEDLOC01  ',
      'IXXXXPADDEDITEM01',
      'VXXXXPADDEDVAR01'
    )
  $sql$),
  'POS sale provider location id must be unpadded',
  'direct insert rejects padded provider_location_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_sales (
      id, restaurant_id, sale_date, item_name, category, quantity_sold,
      gross_sales, net_sales, source_pos, source_record_id,
      provider_location_id, provider_catalog_item_id, provider_variation_id
    ) values (
      'b0000000-0000-4000-8000-000000000502',
      'b0000000-0000-4000-8000-00000000000f',
      '2026-12-01',
      'Padded Catalog Reject',
      'Square',
      1, 12, 12,
      'Square',
      'padded-catalog-reject',
      'LXXXXPADDEDLOC02',
      '  IXXXXPADDEDITEM02  ',
      'VXXXXPADDEDVAR02'
    )
  $sql$),
  'POS sale provider catalog item id must be unpadded',
  'direct insert rejects padded provider_catalog_item_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_sales (
      id, restaurant_id, sale_date, item_name, category, quantity_sold,
      gross_sales, net_sales, source_pos, source_record_id,
      provider_location_id, provider_catalog_item_id, provider_variation_id
    ) values (
      'b0000000-0000-4000-8000-000000000503',
      'b0000000-0000-4000-8000-00000000000f',
      '2026-12-01',
      'Padded Variation Reject',
      'Square',
      1, 12, 12,
      'Square',
      'padded-variation-reject',
      'LXXXXPADDEDLOC03',
      'IXXXXPADDEDITEM03',
      '  VXXXXPADDEDVAR03  '
    )
  $sql$),
  'POS sale provider variation id must be unpadded',
  'direct insert rejects padded provider_variation_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_sales (
      id, restaurant_id, sale_date, item_name, category, quantity_sold,
      gross_sales, net_sales, source_pos, source_record_id,
      provider_location_id, provider_catalog_item_id, provider_variation_id
    ) values (
      'b0000000-0000-4000-8000-000000000504',
      'b0000000-0000-4000-8000-00000000000f',
      '2026-12-01',
      'Trimmed Accept Sale',
      'Square',
      1, 12, 12,
      'Square',
      'trimmed-accept-sale',
      'LXXXXPADDEDLOC04',
      'IXXXXPADDEDITEM04',
      'VXXXXPADDEDVAR04'
    )
  $sql$),
  null,
  'direct insert accepts trimmed provider identity keys'
);

select is(
  (select provider_location_id from public.pos_sales
    where id = 'b0000000-0000-4000-8000-000000000504'),
  'LXXXXPADDEDLOC04',
  'trimmed provider_location_id is stored unchanged'
);

select is(
  (select provider_catalog_item_id from public.pos_sales
    where id = 'b0000000-0000-4000-8000-000000000504'),
  'IXXXXPADDEDITEM04',
  'trimmed provider_catalog_item_id is stored unchanged'
);

select is(
  (select provider_variation_id from public.pos_sales
    where id = 'b0000000-0000-4000-8000-000000000504'),
  'VXXXXPADDEDVAR04',
  'trimmed provider_variation_id is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_sales (
      id, restaurant_id, sale_date, item_name, category, quantity_sold,
      gross_sales, net_sales, source_pos, source_record_id,
      provider_location_id, provider_catalog_item_id, provider_variation_id
    ) values (
      'b0000000-0000-4000-8000-000000000505',
      'b0000000-0000-4000-8000-00000000000f',
      '2026-12-01',
      'Padded Twin Sale',
      'Square',
      1, 12, 12,
      'Square',
      'padded-twin-sale',
      '  LXXXXPADDEDLOC04  ',
      'IXXXXPADDEDITEM04',
      'VXXXXPADDEDVAR04'
    )
  $sql$),
  'POS sale provider location id must be unpadded',
  'padded twin of an existing trimmed provider location is rejected by shape'
);

select is(
  (select count(*)::integer from public.pos_sales
    where restaurant_id = 'b0000000-0000-4000-8000-00000000000f'
      and btrim(coalesce(provider_location_id, '')) = 'LXXXXPADDEDLOC04'
      and btrim(coalesce(provider_catalog_item_id, '')) = 'IXXXXPADDEDITEM04'
      and btrim(coalesce(provider_variation_id, '')) = 'VXXXXPADDEDVAR04'),
  1,
  'only the trimmed provider identity exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_sales (
      id, restaurant_id, sale_date, item_name, category, quantity_sold,
      gross_sales, net_sales, source_pos, source_record_id,
      provider_location_id, provider_catalog_item_id, provider_variation_id
    ) values (
      'b0000000-0000-4000-8000-000000000506',
      'b0000000-0000-4000-8000-00000000000f',
      '2026-12-01',
      'Null Provider Accept Sale',
      'Manual CSV Upload',
      1, 8, 8,
      'Manual CSV Upload',
      'null-provider-accept-sale',
      null,
      null,
      null
    )
  $sql$),
  null,
  'direct insert accepts null provider identity keys'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_sales (
      id, restaurant_id, sale_date, item_name, category, quantity_sold,
      gross_sales, net_sales, source_pos, source_record_id,
      provider_location_id, provider_catalog_item_id, provider_variation_id
    ) values (
      'b0000000-0000-4000-8000-000000000507',
      'b0000000-0000-4000-8000-00000000000f',
      '2026-12-01',
      'Whitespace Location Reject',
      'Square',
      1, 12, 12,
      'Square',
      'whitespace-location-reject',
      '   ',
      'IXXXXPADDEDITEM07',
      'VXXXXPADDEDVAR07'
    )
  $sql$),
  'POS sale provider location id must be unpadded',
  'direct insert rejects whitespace-only provider_location_id twin of null'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_sales (
      id, restaurant_id, sale_date, item_name, category, quantity_sold,
      gross_sales, net_sales, source_pos, source_record_id,
      provider_location_id, provider_catalog_item_id, provider_variation_id
    ) values (
      'b0000000-0000-4000-8000-000000000508',
      'b0000000-0000-4000-8000-00000000000f',
      '2026-12-01',
      'Whitespace Catalog Reject',
      'Square',
      1, 12, 12,
      'Square',
      'whitespace-catalog-reject',
      'LXXXXPADDEDLOC08',
      '   ',
      'VXXXXPADDEDVAR08'
    )
  $sql$),
  'POS sale provider catalog item id must be unpadded',
  'direct insert rejects whitespace-only provider_catalog_item_id twin of null'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_sales (
      id, restaurant_id, sale_date, item_name, category, quantity_sold,
      gross_sales, net_sales, source_pos, source_record_id,
      provider_location_id, provider_catalog_item_id, provider_variation_id
    ) values (
      'b0000000-0000-4000-8000-000000000509',
      'b0000000-0000-4000-8000-00000000000f',
      '2026-12-01',
      'Whitespace Variation Reject',
      'Square',
      1, 12, 12,
      'Square',
      'whitespace-variation-reject',
      'LXXXXPADDEDLOC09',
      'IXXXXPADDEDITEM09',
      '   '
    )
  $sql$),
  'POS sale provider variation id must be unpadded',
  'direct insert rejects whitespace-only provider_variation_id twin of null'
);

select * from finish();
rollback;
