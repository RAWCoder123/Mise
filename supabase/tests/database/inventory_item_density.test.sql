begin;

select plan(14);

create or replace function pg_temp.try_execute(statement text)
returns boolean
language plpgsql
security invoker
as $$
begin
  execute statement;
  return true;
exception
  when others then
    return false;
end;
$$;

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    'd1111111-1111-4111-8111-111111111111',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'density-manager@mise.test',
    crypt('password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()
  ),
  (
    'd2222222-2222-4222-8222-222222222222',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'density-staff@mise.test',
    crypt('password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()
  );

insert into public.restaurants (id, name, cuisine_type)
values
  ('d0000000-0000-4000-8000-000000000001', 'Density Kitchen A', 'Fast casual'),
  ('d0000000-0000-4000-8000-000000000002', 'Density Kitchen B', 'Cafe');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status)
values
  ('d0000000-0000-4000-8000-000000000001', 'd1111111-1111-4111-8111-111111111111', 'manager', 'active'),
  ('d0000000-0000-4000-8000-000000000001', 'd2222222-2222-4222-8222-222222222222', 'staff', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name)
values
  ('d0000000-0000-4000-8000-000000000010', 'd0000000-0000-4000-8000-000000000001', 'Supplier A', 'supplier a'),
  ('d0000000-0000-4000-8000-000000000020', 'd0000000-0000-4000-8000-000000000002', 'Supplier B', 'supplier b');

insert into public.inventory_items (
  id, restaurant_id, item_name, category, unit, current_quantity,
  par_level, reorder_threshold, estimated_unit_cost, supplier_id, supplier_name
)
values
  ('d0000000-0000-4000-8000-000000000011', 'd0000000-0000-4000-8000-000000000001', 'Oil', 'Fat', 'l', 10, 20, 5, 4, 'd0000000-0000-4000-8000-000000000010', 'Supplier A'),
  ('d0000000-0000-4000-8000-000000000012', 'd0000000-0000-4000-8000-000000000001', 'Eggs', 'Dairy', 'case', 2, 4, 1, 30, 'd0000000-0000-4000-8000-000000000010', 'Supplier A'),
  ('d0000000-0000-4000-8000-000000000021', 'd0000000-0000-4000-8000-000000000002', 'Cream', 'Dairy', 'l', 2, 4, 1, 40, 'd0000000-0000-4000-8000-000000000020', 'Supplier B');

select is(
  (select density_verification_status from public.inventory_items where id = 'd0000000-0000-4000-8000-000000000011'),
  'draft',
  'new inventory items start with draft density'
);

select is(
  has_function_privilege(
    'authenticated',
    'public.verify_inventory_item_density(uuid,uuid,numeric)',
    'EXECUTE'
  ),
  true,
  'authenticated operators can call the guarded density RPC'
);

select is(
  has_function_privilege(
    'anon',
    'public.verify_inventory_item_density(uuid,uuid,numeric)',
    'EXECUTE'
  ),
  false,
  'anonymous callers cannot execute density verification'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'd2222222-2222-4222-8222-222222222222', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select is(
  pg_temp.try_execute($sql$
    select public.verify_inventory_item_density(
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000011',
      0.92
    )
  $sql$),
  false,
  'staff cannot verify density'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'd1111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is(
  pg_temp.try_execute($sql$
    select public.verify_inventory_item_density(
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000012',
      1
    )
  $sql$),
  false,
  'package items without mass or volume canonical units cannot verify density'
);

select is(
  pg_temp.try_execute($sql$
    select public.verify_inventory_item_density(
      'd0000000-0000-4000-8000-000000000002',
      'd0000000-0000-4000-8000-000000000021',
      1.03
    )
  $sql$),
  false,
  'a manager cannot verify density for another restaurant'
);

select is(
  pg_temp.try_execute($sql$
    select public.verify_inventory_item_density(
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000011',
      0
    )
  $sql$),
  false,
  'non-positive density is rejected'
);

select is(
  (public.verify_inventory_item_density(
    'd0000000-0000-4000-8000-000000000001',
    'd0000000-0000-4000-8000-000000000011',
    0.92
  )).density_verification_status,
  'verified',
  'a manager can verify density for a mass or volume item'
);

select is(
  (
    select grams_per_milliliter
    from public.inventory_items
    where id = 'd0000000-0000-4000-8000-000000000011'
  ),
  0.92::numeric,
  'density verification stores grams per milliliter'
);
reset role;

select is(
  (
    select count(*)
    from public.audit_logs
    where action = 'inventory_item.density_verified'
      and restaurant_id = 'd0000000-0000-4000-8000-000000000001'
  ),
  1::bigint,
  'density verification records one audit entry'
);

select is(
  has_table_privilege('authenticated', 'public.inventory_items', 'UPDATE'),
  false,
  'authenticated clients cannot directly update inventory density columns'
);

-- Privileged test role exercises the unit-change clear trigger.
update public.inventory_items
set unit = 'case'
where id = 'd0000000-0000-4000-8000-000000000011';

select is(
  (
    select density_verification_status
    from public.inventory_items
    where id = 'd0000000-0000-4000-8000-000000000011'
  ),
  'draft',
  'changing storage unit clears verified density'
);

select is(
  (
    select grams_per_milliliter
    from public.inventory_items
    where id = 'd0000000-0000-4000-8000-000000000011'
  ),
  null,
  'changing storage unit clears the density value'
);

select is(
  (
    select canonical_unit
    from public.inventory_items
    where id = 'd0000000-0000-4000-8000-000000000011'
  ),
  null,
  'unit change to package clears inferred canonical unit as before'
);

select * from finish();
rollback;
