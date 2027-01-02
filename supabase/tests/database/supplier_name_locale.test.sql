create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|throws_ok)\(' supabase/tests/database/supplier_name_locale.test.sql
select plan(12);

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
  ('6a111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'supplier-locale-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()),
  ('6b111111-1111-4111-8111-111111111111', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'supplier-locale-other@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('6a000000-0000-4000-8000-000000000001', 'Locale Kitchen', 'Cafe', 'UTC'),
  ('6b000000-0000-4000-8000-000000000001', 'Other Locale Kitchen', 'Cafe', 'UTC');
insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('6a000000-0000-4000-8000-000000000001', '6a111111-1111-4111-8111-111111111111', 'manager', 'active'),
  ('6b000000-0000-4000-8000-000000000001', '6b111111-1111-4111-8111-111111111111', 'owner', 'active');

-- ---------------------------------------- MISE-005B locale independence
-- Compared as bytea because a text result inherits its argument's collation.
select is(
  (select count(*) from (values
     ('Cafe Roma'), ('FRESH POULTRY SUPPLY'), ('Metro Produce'),
     ('  mixed   CASE  '), ('###'), ('Plain ASCII')
   ) fixture(sample)
   where convert_to(private.normalize_supplier_name(fixture.sample collate "C"), 'UTF8')
     is distinct from
     convert_to(private.normalize_supplier_name(fixture.sample collate "en_US.utf8"), 'UTF8')),
  0::bigint,
  'the supplier discovery key is byte-identical under C and under the database ctype'
);

select is(
  (select count(*) from (values
     ('Café Roma'), ('JALAPEÑO Farms'), ('crème fraîche co'),
     ('Weißbier Haus'), ('Æbleskiver Supply'), ('Müller Produce'),
     ('Łukasz Dairy'), ('café blend')
   ) fixture(sample)
   where convert_to(private.normalize_supplier_name(fixture.sample collate "C"), 'UTF8')
     is distinct from
     convert_to(private.normalize_supplier_name(fixture.sample collate "en_US.utf8"), 'UTF8')),
  0::bigint,
  'accented supplier names are byte-identical under both ctypes too'
);

select is(
  private.normalize_supplier_name('JALAPEÑO Farms'),
  private.normalize_supplier_name('jalapeño farms'),
  'case and accent agree on one supplier discovery key'
);

select is(
  private.normalize_supplier_name('JALAPEÑO Farms'),
  'jalapeno farms',
  'the agreed supplier discovery key is the plain ASCII fold'
);

select is(
  private.normalize_supplier_display_name(E'Fresh\u00a0Poultry\u00a0Supply'),
  'Fresh Poultry Supply',
  'NBSP collapses in display names without depending on LC_CTYPE space classes'
);

select is(
  private.normalize_supplier_display_name('  Café   Roma  '),
  'Café Roma',
  'display normalize preserves accents and operator casing'
);

select is(
  private.normalize_supplier_name('Café Roma'),
  private.normalize_supplier_name('Cafe Roma'),
  'accented and plain spellings share one discovery key'
);

select set_config('request.jwt.claim.sub', '6a111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is(
  (public.create_supplier(
     '6a000000-0000-4000-8000-000000000001',
     '  Café Roma  '
   )).normalized_name,
  'cafe roma',
  'create_supplier stores the locale-pinned discovery key'
);

select throws_ok(
  $$select public.create_supplier(
      '6a000000-0000-4000-8000-000000000001',
      'Cafe Roma'
    )$$,
  '23505',
  'A supplier with this exact normalized name already exists',
  'accent fold collisions fail closed at create time'
);

select set_config('request.jwt.claim.sub', '6b111111-1111-4111-8111-111111111111', true);

select is(
  (public.create_supplier(
     '6b000000-0000-4000-8000-000000000001',
     'Café Roma'
   )).normalized_name,
  'cafe roma',
  'the same discovery key remains isolated per restaurant'
);

select is(
  (select count(*) from public.suppliers
    where restaurant_id = '6b000000-0000-4000-8000-000000000001'
      and normalized_name = 'cafe roma'),
  1::bigint,
  'cross-tenant create does not collide with the other restaurant key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.suppliers (restaurant_id, display_name, normalized_name)
    values (
      '6a000000-0000-4000-8000-000000000001',
      'Broken',
      'not-the-normalized-form'
    );
  $sql$),
  'new row for relation "suppliers" violates check constraint "suppliers_display_name_check"',
  'the CHECK still refuses a forged normalized_name'
);

select * from finish();
rollback;
