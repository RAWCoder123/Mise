create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|throws_ok)\(' supabase/tests/database/canonical_unit_locale.test.sql
select plan(10);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('7a111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'canonical-unit-locale@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('7a000000-0000-4000-8000-000000000001', 'Canonical Unit Locale Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('7a000000-0000-4000-8000-000000000001', '7a111111-1111-4111-8111-111111111111', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name)
values
  ('7a000000-0000-4000-8000-000000000010', '7a000000-0000-4000-8000-000000000001', 'Locale Supplier', 'locale supplier');

-- ---------------------------------------- MISE-005D locale independence
-- Compared as bytea because a text result inherits its argument's collation.
select is(
  (select count(*) from (values
     ('kg'), ('KG'), ('Kilogram'), ('  LB  '), ('fl oz'), ('FLUID OUNCE'),
     ('each'), ('EA'), ('tbsp'), ('Teaspoons')
   ) fixture(sample)
   where convert_to(private.canonical_unit_for_standard_unit(fixture.sample collate "C"), 'UTF8')
     is distinct from
     convert_to(private.canonical_unit_for_standard_unit(fixture.sample collate "en_US.utf8"), 'UTF8')),
  0::bigint,
  'canonical unit keys are byte-identical under C and under the database ctype'
);

select is(
  (select count(*) from (values
     ('kg'), ('KG'), ('Kilogram'), ('  LB  '), ('fl oz'), ('FLUID OUNCE'),
     ('each'), ('EA'), ('tbsp'), ('Teaspoons')
   ) fixture(sample)
   where private.canonical_quantity_per_standard_unit(fixture.sample collate "C")
     is distinct from
     private.canonical_quantity_per_standard_unit(fixture.sample collate "en_US.utf8")),
  0::bigint,
  'canonical quantity factors are identical under C and under the database ctype'
);

select is(
  private.canonical_unit_for_standard_unit('KILOGRAM'),
  'g',
  'ASCII uppercase mass labels still resolve under the C-locale pin'
);

select is(
  private.canonical_unit_for_standard_unit('FL OZ'),
  'ml',
  'multi-word volume labels still resolve under the C-locale pin'
);

select is(
  private.canonical_quantity_per_standard_unit('LB'),
  453.59237,
  'quantity factors keep the exact pound conversion'
);

select is(
  private.canonical_unit_for_standard_unit('K' || U&'\0130' || 'LOGRAM'),
  null,
  'Turkish dotted-I kilogram does not silently match the ASCII arm'
);

select is(
  private.canonical_quantity_per_standard_unit('K' || U&'\0130' || 'LOGRAM'),
  null,
  'Turkish dotted-I kilogram has no quantity factor either'
);

select set_config('request.jwt.claim.sub', '7a111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

insert into public.inventory_items (
  id, restaurant_id, item_name, category, unit, current_quantity,
  par_level, reorder_threshold, estimated_unit_cost, supplier_id, supplier_name
) values (
  '7a000000-0000-4000-8000-000000000011',
  '7a000000-0000-4000-8000-000000000001',
  'Flour',
  'Dry',
  'KG',
  10,
  20,
  5,
  1.5,
  '7a000000-0000-4000-8000-000000000010',
  'Locale Supplier'
);

select is(
  (select canonical_unit from public.inventory_items where id = '7a000000-0000-4000-8000-000000000011'),
  'g',
  'insert trigger still verifies uppercase standard units after the locale pin'
);

select is(
  (select canonical_quantity_per_unit from public.inventory_items where id = '7a000000-0000-4000-8000-000000000011'),
  1000::numeric,
  'insert trigger still projects the kilogram quantity factor'
);

select is(
  (select canonical_unit_verification_status from public.inventory_items where id = '7a000000-0000-4000-8000-000000000011'),
  'verified',
  'deterministic standard units remain verified'
);

select * from finish();
rollback;
