create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' supplier_item_verified_time_actor_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(10);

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
  ('f1111111-1111-4111-8111-11111111111f', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'supplier-item-verified-time-actor-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('f0000000-0000-4000-8000-00000000000f', 'Supplier Item Verified Time Actor Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('f0000000-0000-4000-8000-00000000000f', 'f1111111-1111-4111-8111-11111111111f', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('f0000000-0000-4000-8000-000000000090', 'f0000000-0000-4000-8000-00000000000f', 'Time Actor Produce', 'time actor produce');

select has_function(
  'private',
  'enforce_supplier_item_verified_time_actor_evidence',
  'supplier item verified time actor evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      restaurant_id, supplier_id, supplier_name, item_name, unit,
      estimated_unit_cost, verification_status, verified_at
    ) values (
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000090',
      'Time Actor Produce', 'Roma tomatoes', 'lb',
      2.5, 'draft',
      '2026-11-30T10:00:00Z'::timestamptz
    )
  $sql$),
  'Supplier item verifier is required',
  'direct supplier_items insert cannot mint verified_at without verified_by on draft'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      restaurant_id, supplier_id, supplier_name, item_name, unit,
      estimated_unit_cost, verification_status, verified_at
    ) values (
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000090',
      'Time Actor Produce', 'San Marzano tomatoes', 'lb',
      3.0, 'verified',
      '2026-11-30T10:00:00Z'::timestamptz
    )
  $sql$),
  'Supplier item verifier is required',
  'direct supplier_items insert cannot mint verified_at without verified_by on verified'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      restaurant_id, supplier_id, supplier_name, item_name, unit,
      estimated_unit_cost, verification_status, verified_at
    ) values (
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000090',
      'Time Actor Produce', 'Heirloom tomatoes', 'lb',
      4.0, 'rejected',
      '2026-11-30T10:00:00Z'::timestamptz
    )
  $sql$),
  'Supplier item verifier is required',
  'direct supplier_items insert cannot mint verified_at without verified_by on rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      id, restaurant_id, supplier_id, supplier_name, item_name, unit,
      estimated_unit_cost, verification_status, verified_at, verified_by
    ) values (
      'f0000000-0000-4000-8000-0000000000aa',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000090',
      'Time Actor Produce', 'Cherry tomatoes', 'lb',
      2.0, 'verified',
      '2026-11-30T10:00:00Z'::timestamptz,
      'f1111111-1111-4111-8111-11111111111f'
    )
  $sql$),
  null,
  'direct supplier_items insert with matching actor and time remains allowed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      id, restaurant_id, supplier_id, supplier_name, item_name, unit,
      estimated_unit_cost, verification_status
    ) values (
      'f0000000-0000-4000-8000-0000000000ab',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000090',
      'Time Actor Produce', 'Grape tomatoes', 'lb',
      2.25, 'draft'
    )
  $sql$),
  null,
  'direct supplier_items insert without verification time remains allowed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      id, restaurant_id, supplier_id, supplier_name, item_name, unit,
      estimated_unit_cost, verification_status, verified_by
    ) values (
      'f0000000-0000-4000-8000-0000000000ac',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000090',
      'Time Actor Produce', 'Beefsteak tomatoes', 'lb',
      3.5, 'draft',
      'f1111111-1111-4111-8111-11111111111f'
    )
  $sql$),
  'Supplier item verification time is required',
  'tip coexistence: companion actor⇒time tip rejects verified_by without verified_at'
);

select is(
  pg_temp.error_of($sql$
    update public.supplier_items
    set verified_by = null
    where id = 'f0000000-0000-4000-8000-0000000000aa'
  $sql$),
  null,
  'anonymization UPDATE may clear verified_by while preserving verified_at (INSERT-only tip)'
);

select is(
  (
    select (verified_by is null and verified_at is not null)
    from public.supplier_items
    where id = 'f0000000-0000-4000-8000-0000000000aa'
  ),
  true,
  'anonymization UPDATE clears verified_by while preserving verified_at'
);

select is(
  pg_temp.error_of($sql$
    update public.supplier_items
    set verification_status = 'verified',
      verified_at = clock_timestamp(),
      verified_by = 'f1111111-1111-4111-8111-11111111111f',
      updated_at = clock_timestamp()
    where id = 'f0000000-0000-4000-8000-0000000000ab'
  $sql$),
  null,
  'verification UPDATE with matching actor and time remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
