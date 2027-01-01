begin;

select plan(31);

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

create or replace function pg_temp.execute_error(statement text)
returns text
language plpgsql
security invoker
as $$
begin
  execute statement;
  return null;
exception
  when others then
    return sqlerrm;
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
    'authenticated', 'authenticated', 'ledger-manager-a@mise.test',
    crypt('password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()
  ),
  (
    'd2222222-2222-4222-8222-222222222222',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'ledger-staff-a@mise.test',
    crypt('password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()
  ),
  (
    'd3333333-3333-4333-8333-333333333333',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'ledger-owner-b@mise.test',
    crypt('password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()
  );

insert into public.restaurants (id, name, cuisine_type)
values
  ('d0000000-0000-4000-8000-000000000001', 'Ledger Kitchen A', 'Fast casual'),
  ('e0000000-0000-4000-8000-000000000001', 'Ledger Kitchen B', 'Cafe');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status)
values
  ('d0000000-0000-4000-8000-000000000001', 'd1111111-1111-4111-8111-111111111111', 'manager', 'active'),
  ('d0000000-0000-4000-8000-000000000001', 'd2222222-2222-4222-8222-222222222222', 'staff', 'active'),
  ('e0000000-0000-4000-8000-000000000001', 'd3333333-3333-4333-8333-333333333333', 'owner', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name)
values
  ('d0000000-0000-4000-8000-000000000010', 'd0000000-0000-4000-8000-000000000001', 'Supplier A', 'supplier a'),
  ('e0000000-0000-4000-8000-000000000010', 'e0000000-0000-4000-8000-000000000001', 'Supplier B', 'supplier b');

insert into public.inventory_items (
  id, restaurant_id, item_name, category, unit, current_quantity,
  par_level, reorder_threshold, estimated_unit_cost, supplier_id, supplier_name
)
values
  ('d0000000-0000-4000-8000-000000000011', 'd0000000-0000-4000-8000-000000000001', 'Chicken', 'Protein', 'lb', 10, 20, 5, 4, 'd0000000-0000-4000-8000-000000000010', 'Supplier A'),
  ('e0000000-0000-4000-8000-000000000011', 'e0000000-0000-4000-8000-000000000001', 'Coffee', 'Beverage', 'lb', 10, 20, 5, 8, 'e0000000-0000-4000-8000-000000000010', 'Supplier B');

insert into public.inventory_events (
  restaurant_id, inventory_item_id, event_type, quantity, canonical_unit,
  effective_at, actor_user_id, source, client_event_id, idempotency_key
)
values (
  'e0000000-0000-4000-8000-000000000001',
  'e0000000-0000-4000-8000-000000000011',
  'count', 500, 'g', now() - interval '1 day',
  'd3333333-3333-4333-8333-333333333333',
  'approve_count_session', 'tenant-b-event-1', 'tenant-b-event-1'
);

select is(
  has_function_privilege(
    'authenticated',
    'public.record_inventory_event(uuid,uuid,text,numeric,text,timestamptz,text,text,text,text,text,uuid,jsonb)',
    'EXECUTE'
  ),
  true,
  'authenticated operators can call the guarded event RPC'
);
select is(
  has_function_privilege(
    'anon',
    'public.record_inventory_event(uuid,uuid,text,numeric,text,timestamptz,text,text,text,text,text,uuid,jsonb)',
    'EXECUTE'
  ),
  false,
  'anonymous callers cannot execute the event RPC'
);
select is(
  has_table_privilege('authenticated', 'public.inventory_events', 'INSERT'),
  false,
  'authenticated clients cannot insert inventory events directly'
);
select is(
  has_table_privilege('authenticated', 'public.inventory_events', 'UPDATE'),
  false,
  'authenticated clients cannot update inventory events directly'
);
select is(
  has_table_privilege('authenticated', 'public.inventory_events', 'DELETE'),
  false,
  'authenticated clients cannot delete inventory events directly'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'd2222222-2222-4222-8222-222222222222', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select is(
  pg_temp.try_execute($sql$
    select public.record_inventory_event(
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000011',
      'count', 1000, 'g', now(), 'manual_count',
      'staff-event-1', 'staff-event-1'
    )
  $sql$),
  false,
  'staff cannot record authoritative inventory events'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'd1111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select is(
  pg_temp.try_execute($sql$
    select public.record_inventory_event(
      'e0000000-0000-4000-8000-000000000001',
      'e0000000-0000-4000-8000-000000000011',
      'receipt', 1000, 'g', now(), 'operator_receipt',
      'cross-tenant-event-1', 'cross-tenant-event-1'
    )
  $sql$),
  false,
  'a manager cannot record an event for another restaurant'
);
select is(
  pg_temp.try_execute($sql$
    select public.record_inventory_event(
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000011',
      'count', 1000, 'g', now(), 'manual_count',
      'manager-event-1', 'manager-event-1'
    )
  $sql$),
  false,
  'a manager cannot record a count outside an approved count session'
);
select is(
  pg_temp.try_execute($sql$
    select public.record_inventory_event(
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000011',
      'count', 1000, 'g', now(), 'approve_count_session',
      'manager-spoof-1', 'manager-spoof-1'
    )
  $sql$),
  false,
  'a manager cannot spoof approve_count_session through the ledger RPC'
);
reset role;

-- Seed an audited count via service_role so receipt/waste projection assertions
-- remain anchored to a session-sourced count row.
set local role service_role;
insert into public.inventory_events (
  restaurant_id,
  inventory_item_id,
  event_type,
  quantity,
  canonical_unit,
  effective_at,
  actor_user_id,
  source,
  client_event_id,
  idempotency_key,
  metadata
) values (
  'd0000000-0000-4000-8000-000000000001',
  'd0000000-0000-4000-8000-000000000011',
  'count',
  1000,
  'g',
  now() - interval '30 minutes',
  'd1111111-1111-4111-8111-111111111111',
  'approve_count_session',
  'manager-event-1',
  'manager-event-1',
  '{}'::jsonb
);
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'd1111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
-- Soft-seq recon with operator_receipt supplier attribution: accepted ad-hoc
-- receipts (and identical offline replays) must carry matching supplier_id.
select ok(
  (public.record_inventory_event(
    'd0000000-0000-4000-8000-000000000001',
    'd0000000-0000-4000-8000-000000000011',
    'receipt', 100, 'g', now() - interval '20 minutes', 'operator_receipt',
    'manager-event-2', 'manager-event-2',
    null, null, null,
    jsonb_build_object('supplier_id', 'd0000000-0000-4000-8000-000000000010')
  )).id is not null,
  'an accepted receipt is appended'
);
select is(
  (
    public.record_inventory_event(
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000011',
      'receipt', 100, 'g', now() - interval '20 minutes', 'operator_receipt',
      'manager-event-2', 'manager-event-2',
      null, null, null,
      jsonb_build_object('supplier_id', 'd0000000-0000-4000-8000-000000000010')
    )
  ).id,
  (
    select id from public.inventory_events
    where restaurant_id = 'd0000000-0000-4000-8000-000000000001'
      and client_event_id = 'manager-event-2'
  ),
  'an identical offline replay returns the authoritative event'
);
select is(
  pg_temp.try_execute($sql$
    select public.record_inventory_event(
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000011',
      'receipt', 99, 'g', now() - interval '20 minutes', 'operator_receipt',
      'manager-event-2', 'manager-event-2',
      null, null, null,
      jsonb_build_object('supplier_id', 'd0000000-0000-4000-8000-000000000010')
    )
  $sql$),
  false,
  'a changed offline replay surfaces an idempotency conflict'
);
select ok(
  (public.record_inventory_event(
    'd0000000-0000-4000-8000-000000000001',
    'd0000000-0000-4000-8000-000000000011',
    'waste', 50, 'g', now() - interval '10 minutes', 'operator_waste',
    'manager-event-3', 'manager-event-3'
  )).id is not null,
  'an accepted waste event is appended'
);
select is(
  (
    select round(current_quantity, 6)
    from public.inventory_items
    where id = 'd0000000-0000-4000-8000-000000000011'
  ),
  round(1050::numeric / 453.59237::numeric, 6),
  'canonical events convert into the item native unit during projection'
);
select is(
  pg_temp.try_execute($sql$
    select public.record_inventory_event(
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000011',
      'waste', 2000, 'g', now() - interval '5 minutes', 'operator_waste',
      'manager-event-4', 'manager-event-4'
    )
  $sql$),
  false,
  'an event that would make on-hand negative is rejected atomically'
);
select is(
  pg_temp.execute_error($sql$
    select public.record_inventory_event(
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000011',
      'receipt', 25, 'g', now() + interval '1 day', 'operator_receipt',
      'manager-future-receipt-1', 'manager-future-receipt-1'
    )
  $sql$),
  'Inventory ledger events cannot be effective in the future',
  'a future-dated receipt is rejected by the ledger clock guard'
);
select is(
  pg_temp.execute_error($sql$
    select public.record_inventory_event(
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000011',
      'waste', 5, 'g', now() + interval '1 day', 'operator_waste',
      'manager-future-waste-1', 'manager-future-waste-1'
    )
  $sql$),
  'Inventory ledger events cannot be effective in the future',
  'a future-dated waste event is rejected by the ledger clock guard'
);
-- Counts cannot enter through record_inventory_event after tip count-session
-- authority. Prove the broadened clock guard via service_role insert with
-- approve_count_session provenance so the BEFORE INSERT trigger is exercised.
reset role;
set local role service_role;
select is(
  pg_temp.execute_error($sql$
    insert into public.inventory_events (
      restaurant_id,
      inventory_item_id,
      event_type,
      quantity,
      canonical_unit,
      effective_at,
      actor_user_id,
      source,
      client_event_id,
      idempotency_key,
      metadata
    ) values (
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000011',
      'count',
      1000,
      'g',
      now() + interval '1 day',
      'd1111111-1111-4111-8111-111111111111',
      'approve_count_session',
      'manager-future-count-1',
      'manager-future-count-1',
      '{}'::jsonb
    )
  $sql$),
  'Physical count evidence cannot be effective in the future',
  'a future-dated count still uses the count-specific rejection message'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'd1111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);
select is(
  (
    select round(current_quantity, 6)
    from public.inventory_items
    where id = 'd0000000-0000-4000-8000-000000000011'
  ),
  round(1050::numeric / 453.59237::numeric, 6),
  'a rejected projection leaves on-hand unchanged'
);
select is(
  pg_temp.execute_error($sql$
    select public.record_inventory_event(
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000011',
      'receipt', 1000001, 'g', '2026-07-26T10:25:00Z', 'operator_receipt',
      'manager-oversized-quantity-1', 'manager-oversized-quantity-1'
    )
  $sql$),
  'Inventory event quantity exceeds supported limits',
  'an oversized ledger quantity is rejected by the magnitude bound'
);
select is(
  (select count(*) from public.inventory_events),
  3::bigint,
  'replays and denied writes create no duplicate tenant-visible events'
);
select is(
  (select count(*) from public.inventory_events where restaurant_id = 'e0000000-0000-4000-8000-000000000001'),
  0::bigint,
  'tenant RLS hides the other restaurant event set'
);
reset role;

select is(
  (select count(*) from public.audit_logs where action = 'inventory_event.recorded'),
  3::bigint,
  'each accepted event records one audit entry'
);

set local role service_role;
select is(
  pg_temp.try_execute($sql$
    update public.inventory_events
    set quantity = 500
    where restaurant_id = 'd0000000-0000-4000-8000-000000000001'
  $sql$),
  false,
  'the append-only trigger blocks privileged updates'
);
select is(
  pg_temp.try_execute($sql$
    delete from public.inventory_events
    where restaurant_id = 'd0000000-0000-4000-8000-000000000001'
  $sql$),
  false,
  'the append-only trigger blocks privileged deletes'
);
select is(
  pg_temp.try_execute($sql$
    update public.inventory_events
    set actor_user_id = null
    where restaurant_id = 'd0000000-0000-4000-8000-000000000001'
  $sql$),
  false,
  'service role cannot directly anonymize an inventory event actor'
);
select is(
  pg_temp.execute_error($sql$
    delete from public.restaurants
    where id = 'e0000000-0000-4000-8000-000000000001'
  $sql$),
  null,
  'authorized whole-restaurant deletion can cascade immutable tenant history'
);
select is(
  (
    select count(*)
    from public.inventory_events
    where restaurant_id = 'e0000000-0000-4000-8000-000000000001'
  ),
  0::bigint,
  'tenant cascade removes the deleted restaurant event set'
);
reset role;

select is(
  pg_temp.try_execute($sql$
    delete from auth.users
    where id = 'd1111111-1111-4111-8111-111111111111'
  $sql$),
  true,
  'an operator account can be deleted after recording inventory history'
);
select is(
  (
    select count(*)
    from public.inventory_events
    where restaurant_id = 'd0000000-0000-4000-8000-000000000001'
      and quantity = 1000
      and actor_user_id is null
  ),
  1::bigint,
  'account deletion preserves the inventory event and anonymizes only its actor'
);
select is(
  (
    select count(*)
    from public.inventory_events
    where restaurant_id = 'd0000000-0000-4000-8000-000000000001'
      and client_event_id = 'manager-event-1'
      and idempotency_key = 'manager-event-1'
  ),
  1::bigint,
  'account deletion preserves immutable replay identity'
);

select * from finish();
rollback;
