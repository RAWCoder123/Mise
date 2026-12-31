create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|ok|throws_ok|lives_ok)\(' supabase/tests/database/rename_supplier_cntrl_locale.test.sql
select plan(8);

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
  ('7a111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'rename-cntrl-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()),
  ('7b111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'rename-cntrl-staff@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('7a000000-0000-4000-8000-000000000001', 'Rename Cntrl Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('7a000000-0000-4000-8000-000000000001', '7a111111-1111-4111-8111-111111111111', 'manager', 'active'),
  ('7a000000-0000-4000-8000-000000000001', '7b111111-1111-4111-8111-111111111111', 'staff', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  (
    '7a000000-0000-4000-8000-000000000010',
    '7a000000-0000-4000-8000-000000000001',
    'Metro Produce',
    'metro produce'
  ),
  (
    '7a000000-0000-4000-8000-000000000011',
    '7a000000-0000-4000-8000-000000000001',
    'Fresh Poultry',
    'fresh poultry'
  );

-- Source pin: admission must use the C-locale class test, not bare [[:cntrl:]].
select ok(
  pg_catalog.pg_get_functiondef('public.rename_supplier(uuid,uuid,text)'::regprocedure)
    ~* '(coalesce\(p_display_name,\s*''''\)\s+collate\s+"C"\)\s*~\s*''\[\[:cntrl:\]\]''',
  'rename_supplier admission pins [[:cntrl:]] under COLLATE "C"'
);

select ok(
  pg_catalog.pg_get_functiondef('public.rename_supplier(uuid,uuid,text)'::regprocedure)
    !~* 'coalesce\(p_display_name,\s*''''\)\s*~\s*''\[\[:cntrl:\]\]''',
  'rename_supplier no longer uses an unpinned [[:cntrl:]] admission test'
);

select set_config('request.jwt.claim.sub', '7a111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
set local role authenticated;

select is(
  pg_temp.error_of($$select public.rename_supplier(
    '7a000000-0000-4000-8000-000000000001',
    '7a000000-0000-4000-8000-000000000010',
    E'Metro\tProduce'
  )$$),
  'Supplier name must be between 1 and 160 characters without control characters',
  'rename rejects ASCII tab under the C-locale control class'
);

select is(
  pg_temp.error_of($$select public.rename_supplier(
    '7a000000-0000-4000-8000-000000000001',
    '7a000000-0000-4000-8000-000000000010',
    E'Metro\u0001Produce'
  )$$),
  'Supplier name must be between 1 and 160 characters without control characters',
  'rename rejects ASCII SOH under the C-locale control class'
);

select lives_ok(
  $$select public.rename_supplier(
    '7a000000-0000-4000-8000-000000000001',
    '7a000000-0000-4000-8000-000000000010',
    'Metro Produce Co'
  )$$,
  'rename still accepts a clean display name'
);

select is(
  (select display_name from public.suppliers
    where id = '7a000000-0000-4000-8000-000000000010'),
  'Metro Produce Co',
  'successful rename persists the new display name'
);

reset role;
select set_config('request.jwt.claim.sub', '7b111111-1111-4111-8111-111111111111', true);
set local role authenticated;

select is(
  pg_temp.error_of($$select public.rename_supplier(
    '7a000000-0000-4000-8000-000000000001',
    '7a000000-0000-4000-8000-000000000011',
    'Staff Rename'
  )$$),
  'Not authorized for this restaurant',
  'staff still cannot rename purchasing authority'
);

reset role;

select is(
  (select display_name from public.suppliers
    where id = '7a000000-0000-4000-8000-000000000011'),
  'Fresh Poultry',
  'failed staff rename leaves the supplier unchanged'
);

select * from finish();
rollback;
