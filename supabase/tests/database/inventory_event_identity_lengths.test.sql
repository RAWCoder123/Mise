begin;

select plan(8);

create or replace function pg_temp.error_of(statement text)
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
    'b1111111-1111-4111-8111-111111111111',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'identity-len-manager@mise.test',
    crypt('password', gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now()
  );

insert into public.restaurants (id, name, cuisine_type)
values ('b0000000-0000-4000-8000-000000000001', 'Identity Length Kitchen', 'Fast casual');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status)
values (
  'b0000000-0000-4000-8000-000000000001',
  'b1111111-1111-4111-8111-111111111111',
  'manager',
  'active'
);

insert into public.suppliers (id, restaurant_id, display_name, normalized_name)
values (
  'b0000000-0000-4000-8000-000000000010',
  'b0000000-0000-4000-8000-000000000001',
  'Identity Length Supplier',
  'identity length supplier'
);

insert into public.inventory_items (
  id, restaurant_id, item_name, category, unit, current_quantity,
  par_level, reorder_threshold, estimated_unit_cost, supplier_id, supplier_name
)
values (
  'b0000000-0000-4000-8000-000000000011',
  'b0000000-0000-4000-8000-000000000001',
  'Chicken', 'Protein', 'lb', 10, 20, 5, 4,
  'b0000000-0000-4000-8000-000000000010',
  'Identity Length Supplier'
);

select ok(
  exists (
    select 1
    from pg_proc
    where pronamespace = 'private'::regnamespace
      and proname = 'reject_oversized_inventory_event_identity'
  ),
  'oversized inventory event identity guard function exists'
);

select ok(
  exists (
    select 1
    from pg_trigger
    where tgname = 'reject_oversized_inventory_event_identity'
      and tgrelid = 'public.inventory_events'::regclass
  ),
  'oversized inventory event identity guard trigger is installed'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'b1111111-1111-4111-8111-111111111111', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

-- Soft-seq recon with tip receipt-source allowlist: an 80-character source is
-- proven on usage (receipts may only claim operator_receipt / supplier_delivery).
select ok(
  (public.record_inventory_event(
    'b0000000-0000-4000-8000-000000000001',
    'b0000000-0000-4000-8000-000000000011',
    'usage', 100, 'g', now() - interval '1 hour',
    repeat('s', 80),
    'identity-len-boundary-source',
    'identity-len-boundary-source'
  )).id is not null,
  'an 80-character source remains accepted'
);

-- Soft-seq recon with operator_receipt supplier attribution: accepted ad-hoc
-- receipts must carry metadata.supplier_id matching the inventory item.
select ok(
  (public.record_inventory_event(
    'b0000000-0000-4000-8000-000000000001',
    'b0000000-0000-4000-8000-000000000011',
    'receipt', 100, 'g', now() - interval '1 hour',
    'operator_receipt',
    repeat('c', 200),
    'identity-len-boundary-client-event',
    null, null, null,
    jsonb_build_object('supplier_id', 'b0000000-0000-4000-8000-000000000010')
  )).id is not null,
  'a 200-character client_event_id remains accepted'
);

select ok(
  (public.record_inventory_event(
    'b0000000-0000-4000-8000-000000000001',
    'b0000000-0000-4000-8000-000000000011',
    'receipt', 100, 'g', now() - interval '1 hour',
    'operator_receipt',
    'identity-len-boundary-idempotency-client',
    repeat('i', 240),
    null, null, null,
    jsonb_build_object('supplier_id', 'b0000000-0000-4000-8000-000000000010')
  )).id is not null,
  'a 240-character idempotency_key remains accepted'
);

select is(
  pg_temp.error_of($sql$
    select public.record_inventory_event(
      'b0000000-0000-4000-8000-000000000001',
      'b0000000-0000-4000-8000-000000000011',
      'usage', 100, 'g', now() - interval '1 hour',
      repeat('s', 81),
      'identity-len-oversized-source',
      'identity-len-oversized-source'
    )
  $sql$),
  'Inventory event source is too long',
  'an oversized source fails closed with a terminal message'
);

select is(
  pg_temp.error_of($sql$
    select public.record_inventory_event(
      'b0000000-0000-4000-8000-000000000001',
      'b0000000-0000-4000-8000-000000000011',
      'receipt', 100, 'g', now() - interval '1 hour',
      'operator_receipt',
      repeat('c', 201),
      'identity-len-oversized-client-event',
      null, null, null,
      jsonb_build_object('supplier_id', 'b0000000-0000-4000-8000-000000000010')
    )
  $sql$),
  'Inventory event client event id is too long',
  'an oversized client_event_id fails closed with a terminal message'
);

select is(
  pg_temp.error_of($sql$
    select public.record_inventory_event(
      'b0000000-0000-4000-8000-000000000001',
      'b0000000-0000-4000-8000-000000000011',
      'receipt', 100, 'g', now() - interval '1 hour',
      'operator_receipt',
      'identity-len-oversized-idempotency-client',
      repeat('i', 241),
      null, null, null,
      jsonb_build_object('supplier_id', 'b0000000-0000-4000-8000-000000000010')
    )
  $sql$),
  'Inventory event idempotency key is too long',
  'an oversized idempotency_key fails closed with a terminal message'
);

select * from finish();
rollback;
