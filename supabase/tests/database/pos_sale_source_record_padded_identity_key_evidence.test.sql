create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' pos_sale_source_record_padded_identity_key_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(9);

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
  ('c1111111-1111-4111-8111-11111111111f', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-pos-sale-source-record-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('c0000000-0000-4000-8000-00000000000f', 'Padded POS Sale Source Record Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('c0000000-0000-4000-8000-00000000000f', 'c1111111-1111-4111-8111-11111111111f', 'manager', 'active');

select has_function(
  'private',
  'enforce_pos_sale_source_record_padded_identity_key_evidence',
  'padded POS sale source_record_id identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_sales (
      id, restaurant_id, sale_date, item_name, category, quantity_sold,
      gross_sales, net_sales, source_pos, source_record_id
    ) values (
      'c0000000-0000-4000-8000-000000000501',
      'c0000000-0000-4000-8000-00000000000f',
      '2026-12-01',
      'Padded Source Record Reject',
      'Square',
      1, 12, 12,
      'Square',
      '  square_order-1_line-1  '
    )
  $sql$),
  'POS sale source record id must be unpadded',
  'direct insert rejects padded source_record_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_sales (
      id, restaurant_id, sale_date, item_name, category, quantity_sold,
      gross_sales, net_sales, source_pos, source_record_id
    ) values (
      'c0000000-0000-4000-8000-000000000502',
      'c0000000-0000-4000-8000-00000000000f',
      '2026-12-01',
      'Tab Padded Source Record Reject',
      'Square',
      1, 12, 12,
      'Square',
      E'\tsquare_order-2_line-1\n'
    )
  $sql$),
  'POS sale source record id must be unpadded',
  'direct insert rejects tab/newline-padded source_record_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_sales (
      id, restaurant_id, sale_date, item_name, category, quantity_sold,
      gross_sales, net_sales, source_pos, source_record_id
    ) values (
      'c0000000-0000-4000-8000-000000000503',
      'c0000000-0000-4000-8000-00000000000f',
      '2026-12-01',
      'Trimmed Accept Sale',
      'Square',
      1, 12, 12,
      'Square',
      'square_order-3_line-1'
    )
  $sql$),
  null,
  'direct insert accepts trimmed source_record_id'
);

select is(
  (select source_record_id from public.pos_sales
    where id = 'c0000000-0000-4000-8000-000000000503'),
  'square_order-3_line-1',
  'trimmed source_record_id is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_sales (
      id, restaurant_id, sale_date, item_name, category, quantity_sold,
      gross_sales, net_sales, source_pos, source_record_id
    ) values (
      'c0000000-0000-4000-8000-000000000504',
      'c0000000-0000-4000-8000-00000000000f',
      '2026-12-01',
      'Null Source Record Accept Sale',
      'Manual CSV Upload',
      1, 8, 8,
      'Manual CSV Upload',
      null
    )
  $sql$),
  null,
  'direct insert accepts null source_record_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_sales (
      id, restaurant_id, sale_date, item_name, category, quantity_sold,
      gross_sales, net_sales, source_pos, source_record_id
    ) values (
      'c0000000-0000-4000-8000-000000000505',
      'c0000000-0000-4000-8000-00000000000f',
      '2026-12-01',
      'Padded Twin Sale',
      'Square',
      1, 12, 12,
      'Square',
      '  square_order-3_line-1  '
    )
  $sql$),
  'POS sale source record id must be unpadded',
  'padded twin of an existing trimmed source_record_id is rejected by shape'
);

select is(
  (select count(*)::integer from public.pos_sales
    where restaurant_id = 'c0000000-0000-4000-8000-00000000000f'
      and source_pos = 'Square'
      and btrim(coalesce(source_record_id, '')) = 'square_order-3_line-1'),
  1,
  'only the trimmed source_record_id exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_sales (
      id, restaurant_id, sale_date, item_name, category, quantity_sold,
      gross_sales, net_sales, source_pos, source_record_id
    ) values (
      'c0000000-0000-4000-8000-000000000506',
      'c0000000-0000-4000-8000-00000000000f',
      '2026-12-01',
      'Whitespace Source Record Reject',
      'Square',
      1, 12, 12,
      'Square',
      '   '
    )
  $sql$),
  'POS sale source record id must be unpadded',
  'direct insert rejects whitespace-only source_record_id before length(trim) CHECK'
);

select * from finish();
rollback;
