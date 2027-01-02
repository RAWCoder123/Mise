create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' supplier_delivery_padded_identity_key_evidence.test.sql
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
   'authenticated', 'authenticated', 'padded-delivery-identity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('e0000000-0000-4000-8000-00000000000a', 'Padded Delivery Identity Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('e0000000-0000-4000-8000-00000000000a', 'e1111111-1111-4111-8111-11111111111a', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('e0000000-0000-4000-8000-000000000090', 'e0000000-0000-4000-8000-00000000000a', 'Evidence Produce', 'evidence produce');

insert into public.inventory_items (
  id, restaurant_id, item_name, category, unit, current_quantity,
  par_level, reorder_threshold, estimated_unit_cost, supplier_id, supplier_name,
  canonical_unit, canonical_quantity_per_unit,
  canonical_unit_verification_status, canonical_unit_verified_at, canonical_unit_verified_by
) values
  (
    'e0000000-0000-4000-8000-000000000091', 'e0000000-0000-4000-8000-00000000000a',
    'Onions', 'Produce', 'lb', 10, 20, 5, 1.5,
    'e0000000-0000-4000-8000-000000000090', 'Evidence Produce',
    'g', 453.592, 'verified', now(), 'e1111111-1111-4111-8111-11111111111a'
  );

insert into public.supplier_orders (
  id, restaurant_id, supplier_id, supplier_name, order_message, status, delivery_date
) values
  (
    'e0000000-0000-4000-8000-000000000201',
    'e0000000-0000-4000-8000-00000000000a',
    'e0000000-0000-4000-8000-000000000090',
    'Evidence Produce',
    'Padded identity receive fixture',
    'sent',
    current_date + 1
  ),
  (
    'e0000000-0000-4000-8000-000000000202',
    'e0000000-0000-4000-8000-00000000000a',
    'e0000000-0000-4000-8000-000000000090',
    'Evidence Produce',
    'Padded identity trimmed direct fixture',
    'sent',
    current_date + 1
  );

select has_function(
  'private',
  'enforce_supplier_delivery_padded_identity_key_evidence',
  'padded supplier delivery identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_deliveries (
      restaurant_id, supplier_order_id, status, received_at, verified_by,
      client_delivery_id, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'e0000000-0000-4000-8000-000000000201',
      'unverified', now(),
      'e1111111-1111-4111-8111-11111111111a',
      '  client-padded-delivery-1  ',
      'supplier_delivery:client-padded-delivery-1'
    )
  $sql$),
  'Supplier delivery client delivery id must be non-blank and unpadded',
  'direct insert rejects padded client_delivery_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_deliveries (
      restaurant_id, supplier_order_id, status, received_at, verified_by,
      client_delivery_id, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'e0000000-0000-4000-8000-000000000201',
      'unverified', now(),
      'e1111111-1111-4111-8111-11111111111a',
      'client-padded-idem-1',
      '  supplier_delivery:client-padded-idem-1  '
    )
  $sql$),
  'Supplier delivery idempotency key must be non-blank and unpadded',
  'direct insert rejects padded idempotency_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_deliveries (
      restaurant_id, supplier_order_id, status, received_at, verified_by,
      client_delivery_id, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'e0000000-0000-4000-8000-000000000201',
      'unverified', now(),
      'e1111111-1111-4111-8111-11111111111a',
      E'\tclient-padded-tab-1\n',
      'supplier_delivery:client-padded-tab-1'
    )
  $sql$),
  'Supplier delivery client delivery id must be non-blank and unpadded',
  'direct insert rejects tab/newline-padded client_delivery_id'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'e1111111-1111-4111-8111-11111111111a', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is(
  pg_temp.error_of($sql$
    select public.record_supplier_delivery(
      'e0000000-0000-4000-8000-00000000000a',
      'e0000000-0000-4000-8000-000000000201',
      '  client-padded-rpc-1  ',
      now(),
      '[{"inventoryItemId":"e0000000-0000-4000-8000-000000000091","orderedQuantity":453.592,"receivedQuantity":453.592,"damagedQuantity":0,"missingQuantity":0,"canonicalUnit":"g","unitPrice":1.5}]'::jsonb,
      1.5,
      'Received intact'
    )
  $sql$),
  null,
  'RPC padded identity keys still trim and record'
);

select is(
  (select client_delivery_id from public.supplier_deliveries
    where client_delivery_id = 'client-padded-rpc-1'),
  'client-padded-rpc-1',
  'RPC padded client_delivery_id stores the trimmed identity'
);

select is(
  (select idempotency_key from public.supplier_deliveries
    where client_delivery_id = 'client-padded-rpc-1'),
  'supplier_delivery:client-padded-rpc-1',
  'RPC padded idempotency_key stores the trimmed identity'
);

reset role;

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_deliveries (
      restaurant_id, supplier_order_id, status, received_at, verified_by,
      client_delivery_id, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'e0000000-0000-4000-8000-000000000202',
      'unverified', now(),
      'e1111111-1111-4111-8111-11111111111a',
      'client-padded-ok-1',
      'supplier_delivery:client-padded-ok-1'
    )
  $sql$),
  null,
  'direct insert accepts trimmed identity keys'
);

select is(
  (select client_delivery_id from public.supplier_deliveries
    where client_delivery_id = 'client-padded-ok-1'),
  'client-padded-ok-1',
  'trimmed client_delivery_id is stored unchanged'
);

select is(
  (select idempotency_key from public.supplier_deliveries
    where client_delivery_id = 'client-padded-ok-1'),
  'supplier_delivery:client-padded-ok-1',
  'trimmed idempotency_key is stored unchanged'
);

select * from finish();
rollback;
