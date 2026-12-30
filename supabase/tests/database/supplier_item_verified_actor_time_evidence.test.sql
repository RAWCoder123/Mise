create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' supplier_item_verified_actor_time_evidence.test.sql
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
  ('e1111111-1111-4111-8111-11111111111a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'supplier-item-verified-actor-time-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('e0000000-0000-4000-8000-00000000000a', 'Supplier Item Verified Actor Time Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('e0000000-0000-4000-8000-00000000000a', 'e1111111-1111-4111-8111-11111111111a', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('e0000000-0000-4000-8000-000000000090', 'e0000000-0000-4000-8000-00000000000a', 'Actor Time Produce', 'actor time produce');

select has_function(
  'private',
  'enforce_supplier_item_verified_actor_time_evidence',
  'supplier item verified actor time evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      restaurant_id, supplier_id, supplier_name, item_name, unit,
      estimated_unit_cost, verification_status, verified_by
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'e0000000-0000-4000-8000-000000000090',
      'Actor Time Produce', 'Roma tomatoes', 'lb',
      2.5, 'draft', 'e1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  'Supplier item verification time is required',
  'direct supplier_items insert cannot mint verified_by without verified_at on draft'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      restaurant_id, supplier_id, supplier_name, item_name, unit,
      estimated_unit_cost, verification_status, verified_by
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'e0000000-0000-4000-8000-000000000090',
      'Actor Time Produce', 'San Marzano tomatoes', 'lb',
      3.0, 'verified', 'e1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  'Supplier item verification time is required',
  'direct supplier_items insert cannot mint verified_by without verified_at on verified'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      restaurant_id, supplier_id, supplier_name, item_name, unit,
      estimated_unit_cost, verification_status, verified_by
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'e0000000-0000-4000-8000-000000000090',
      'Actor Time Produce', 'Heirloom tomatoes', 'lb',
      4.0, 'rejected', 'e1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  'Supplier item verification time is required',
  'direct supplier_items insert cannot mint verified_by without verified_at on rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      id, restaurant_id, supplier_id, supplier_name, item_name, unit,
      estimated_unit_cost, verification_status, verified_at, verified_by
    ) values (
      'e0000000-0000-4000-8000-0000000000aa',
      'e0000000-0000-4000-8000-00000000000a',
      'e0000000-0000-4000-8000-000000000090',
      'Actor Time Produce', 'Cherry tomatoes', 'lb',
      2.0, 'verified',
      '2026-11-30T09:00:00Z'::timestamptz,
      'e1111111-1111-4111-8111-11111111111a'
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
      'e0000000-0000-4000-8000-0000000000ab',
      'e0000000-0000-4000-8000-00000000000a',
      'e0000000-0000-4000-8000-000000000090',
      'Actor Time Produce', 'Grape tomatoes', 'lb',
      2.25, 'draft'
    )
  $sql$),
  null,
  'direct supplier_items insert without verifier actor remains allowed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_items (
      id, restaurant_id, supplier_id, supplier_name, item_name, unit,
      estimated_unit_cost, verification_status, verified_at
    ) values (
      'e0000000-0000-4000-8000-0000000000ac',
      'e0000000-0000-4000-8000-00000000000a',
      'e0000000-0000-4000-8000-000000000090',
      'Actor Time Produce', 'Beefsteak tomatoes', 'lb',
      3.5, 'draft',
      '2026-11-30T09:00:00Z'::timestamptz
    )
  $sql$),
  'Supplier item verifier is required',
  'tip coexistence: companion time⇒actor tip rejects verified_at without verified_by'
);

select is(
  pg_temp.error_of($sql$
    update public.supplier_items
    set verified_by = null
    where id = 'e0000000-0000-4000-8000-0000000000aa'
  $sql$),
  null,
  'anonymization UPDATE may clear verified_by while preserving verified_at (INSERT-only tip)'
);

select is(
  (
    select (verified_by is null and verified_at is not null)
    from public.supplier_items
    where id = 'e0000000-0000-4000-8000-0000000000aa'
  ),
  true,
  'anonymization UPDATE clears verified_by while preserving verified_at'
);

select is(
  pg_temp.error_of($sql$
    update public.supplier_items
    set verification_status = 'verified',
      verified_at = clock_timestamp(),
      verified_by = 'e1111111-1111-4111-8111-11111111111a',
      updated_at = clock_timestamp()
    where id = 'e0000000-0000-4000-8000-0000000000ab'
  $sql$),
  null,
  'verification UPDATE with matching actor and time remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
