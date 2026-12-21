begin;

select plan(17);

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
    'f1111111-1111-4111-8111-111111111111',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'canonical-manager@mise.test',
    crypt('password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()
  ),
  (
    'f2222222-2222-4222-8222-222222222222',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'canonical-staff@mise.test',
    crypt('password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()
  );

insert into public.restaurants (id, name, cuisine_type)
values
  ('f0000000-0000-4000-8000-000000000001', 'Canonical Kitchen A', 'Fast casual'),
  ('f0000000-0000-4000-8000-000000000002', 'Canonical Kitchen B', 'Cafe');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status)
values
  ('f0000000-0000-4000-8000-000000000001', 'f1111111-1111-4111-8111-111111111111', 'manager', 'active'),
  ('f0000000-0000-4000-8000-000000000001', 'f2222222-2222-4222-8222-222222222222', 'staff', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name)
values
  ('f0000000-0000-4000-8000-000000000010', 'f0000000-0000-4000-8000-000000000001', 'Supplier A', 'supplier a'),
  ('f0000000-0000-4000-8000-000000000020', 'f0000000-0000-4000-8000-000000000002', 'Supplier B', 'supplier b');

insert into public.inventory_items (
  id, restaurant_id, item_name, category, unit, current_quantity,
  par_level, reorder_threshold, estimated_unit_cost, supplier_id, supplier_name
)
values
  ('f0000000-0000-4000-8000-000000000011', 'f0000000-0000-4000-8000-000000000001', 'Chicken', 'Protein', 'lb', 10, 20, 5, 4, 'f0000000-0000-4000-8000-000000000010', 'Supplier A'),
  ('f0000000-0000-4000-8000-000000000012', 'f0000000-0000-4000-8000-000000000001', 'Eggs', 'Dairy', 'case', 2, 4, 1, 30, 'f0000000-0000-4000-8000-000000000010', 'Supplier A'),
  ('f0000000-0000-4000-8000-000000000021', 'f0000000-0000-4000-8000-000000000002', 'Coffee', 'Beverage', 'case', 2, 4, 1, 40, 'f0000000-0000-4000-8000-000000000020', 'Supplier B');

select is(
  (select canonical_unit from public.inventory_items where id = 'f0000000-0000-4000-8000-000000000011'),
  'g',
  'standard mass units normalize to grams'
);
select is(
  (select canonical_unit_verification_status from public.inventory_items where id = 'f0000000-0000-4000-8000-000000000011'),
  'verified',
  'deterministic standard units are marked verified'
);
select is(
  (select canonical_unit from public.inventory_items where id = 'f0000000-0000-4000-8000-000000000012'),
  null,
  'item-specific package units do not infer a canonical dimension'
);
select is(
  (select canonical_unit_verification_status from public.inventory_items where id = 'f0000000-0000-4000-8000-000000000012'),
  'draft',
  'ambiguous package units remain draft'
);
select is(
  has_function_privilege(
    'authenticated',
    'public.verify_inventory_item_canonical_unit(uuid,uuid,text,numeric)',
    'EXECUTE'
  ),
  true,
  'authenticated operators can call the guarded verification RPC'
);
select is(
  has_function_privilege(
    'anon',
    'public.verify_inventory_item_canonical_unit(uuid,uuid,text,numeric)',
    'EXECUTE'
  ),
  false,
  'anonymous callers cannot execute canonical verification'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'f2222222-2222-4222-8222-222222222222', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select is(
  pg_temp.try_execute($sql$
    select public.verify_inventory_item_canonical_unit(
      'f0000000-0000-4000-8000-000000000001',
      'f0000000-0000-4000-8000-000000000012',
      'each',
      24
    )
  $sql$),
  false,
  'staff cannot verify a canonical unit'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'f1111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select is(
  pg_temp.try_execute($sql$
    select public.record_inventory_event(
      'f0000000-0000-4000-8000-000000000001',
      'f0000000-0000-4000-8000-000000000012',
      'count', 24, 'each', now(), 'manual_count',
      'canonical-unverified-1', 'canonical-unverified-1'
    )
  $sql$),
  false,
  'unverified package items cannot create authoritative events'
);
select is(
  pg_temp.try_execute($sql$
    select public.verify_inventory_item_canonical_unit(
      'f0000000-0000-4000-8000-000000000002',
      'f0000000-0000-4000-8000-000000000021',
      'each',
      12
    )
  $sql$),
  false,
  'a manager cannot verify another restaurant item'
);
select is(
  (public.verify_inventory_item_canonical_unit(
    'f0000000-0000-4000-8000-000000000001',
    'f0000000-0000-4000-8000-000000000012',
    'each',
    24
  )).canonical_unit,
  'each',
  'a manager can verify a scoped package item'
);
select is(
  (
    select canonical_quantity_per_unit
    from public.inventory_items
    where id = 'f0000000-0000-4000-8000-000000000012'
  ),
  24::numeric,
  'package verification records the item-specific canonical conversion'
);
select is(
  pg_temp.try_execute($sql$
    select public.record_inventory_event(
      'f0000000-0000-4000-8000-000000000001',
      'f0000000-0000-4000-8000-000000000012',
      'receipt', 24, 'g', now(), 'operator_receipt',
      'canonical-mismatch-1', 'canonical-mismatch-1'
    )
  $sql$),
  false,
  'event units cannot differ from the verified item unit'
);
select is(
  pg_temp.try_execute($sql$
    select public.record_inventory_event(
      'f0000000-0000-4000-8000-000000000001',
      'f0000000-0000-4000-8000-000000000012',
      'count', 24, 'each', now(), 'manual_count',
      'canonical-match-1', 'canonical-match-1'
    )
  $sql$),
  false,
  'verified counts still cannot use the ledger RPC outside session approval'
);
-- Soft-seq recon with operator_receipt supplier attribution: accepted ad-hoc
-- receipts must carry metadata.supplier_id matching the inventory item.
select ok(
  (public.record_inventory_event(
    'f0000000-0000-4000-8000-000000000001',
    'f0000000-0000-4000-8000-000000000012',
    'receipt', 24, 'each', now(), 'operator_receipt',
    'canonical-match-1', 'canonical-match-1',
    null, null, null,
    jsonb_build_object('supplier_id', 'f0000000-0000-4000-8000-000000000010')
  )).id is not null,
  'a verified matching unit can create an authoritative non-count event'
);
reset role;

select is(
  (
    select count(*)
    from public.audit_logs
    where action = 'inventory_item.canonical_unit_verified'
      and restaurant_id = 'f0000000-0000-4000-8000-000000000001'
  ),
  1::bigint,
  'canonical verification records one audit entry'
);
select is(
  has_table_privilege('authenticated', 'public.inventory_items', 'UPDATE'),
  false,
  'authenticated clients cannot directly update canonical authority'
);

set local role service_role;
select is(
  pg_temp.try_execute($sql$
    insert into public.inventory_items (
      id, restaurant_id, item_name, category, unit, current_quantity,
      par_level, reorder_threshold, estimated_unit_cost, supplier_id, supplier_name
    ) values (
      'f0000000-0000-4000-8000-000000000022',
      'f0000000-0000-4000-8000-000000000002',
      'Service-seeded flour', 'Dry goods', 'lb', 8, 16, 4, 2,
      'f0000000-0000-4000-8000-000000000020', 'Supplier B'
    )
  $sql$),
  true,
  'the server-only service role can seed an item through the private normalization trigger'
);
select is(
  (
    select canonical_unit
    from public.inventory_items
    where id = 'f0000000-0000-4000-8000-000000000022'
  ),
  'g',
  'service-seeded standard units receive the same canonical authority'
);
reset role;

select * from finish();
rollback;
