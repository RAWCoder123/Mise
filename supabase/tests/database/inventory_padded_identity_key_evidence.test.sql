create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' inventory_padded_identity_key_evidence.test.sql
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
  ('c1111111-1111-4111-8111-11111111111a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-identity-key-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('c0000000-0000-4000-8000-00000000000a', 'Padded Identity Key Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('c0000000-0000-4000-8000-00000000000a', 'c1111111-1111-4111-8111-11111111111a', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('c0000000-0000-4000-8000-000000000090', 'c0000000-0000-4000-8000-00000000000a', 'Evidence Co', 'evidence co');

insert into public.inventory_items (
  id, restaurant_id, item_name, category, unit, current_quantity,
  par_level, reorder_threshold, estimated_unit_cost, supplier_id, supplier_name,
  canonical_unit, canonical_quantity_per_unit,
  canonical_unit_verification_status, canonical_unit_verified_at, canonical_unit_verified_by
) values
  (
    'c0000000-0000-4000-8000-000000000091', 'c0000000-0000-4000-8000-00000000000a',
    'Onions', 'Produce', 'lb', 10, 20, 5, 1.5,
    'c0000000-0000-4000-8000-000000000090', 'Evidence Co',
    'g', 453.592, 'verified', now(), 'c1111111-1111-4111-8111-11111111111a'
  );

select has_function(
  'private',
  'enforce_inventory_padded_identity_key_evidence',
  'padded identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.inventory_events (
      restaurant_id, inventory_item_id, event_type, quantity, canonical_unit,
      effective_at, actor_user_id, source, source_reference,
      client_event_id, idempotency_key, reason_code, metadata
    ) values (
      'c0000000-0000-4000-8000-00000000000a',
      'c0000000-0000-4000-8000-000000000091',
      'adjustment', 1, 'g', now(),
      'c1111111-1111-4111-8111-11111111111a',
      'operator_adjustment', null,
      '  client-padded-id-1  ', 'idem-padded-id-ok-1',
      null, '{}'::jsonb
    )
  $sql$),
  'Inventory event client event id must be non-blank and unpadded',
  'direct insert rejects padded client_event_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.inventory_events (
      restaurant_id, inventory_item_id, event_type, quantity, canonical_unit,
      effective_at, actor_user_id, source, source_reference,
      client_event_id, idempotency_key, reason_code, metadata
    ) values (
      'c0000000-0000-4000-8000-00000000000a',
      'c0000000-0000-4000-8000-000000000091',
      'adjustment', 1, 'g', now(),
      'c1111111-1111-4111-8111-11111111111a',
      'operator_adjustment', null,
      'client-padded-idem-1', '  idem-padded-key-1  ',
      null, '{}'::jsonb
    )
  $sql$),
  'Inventory event idempotency key must be non-blank and unpadded',
  'direct insert rejects padded idempotency_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.inventory_events (
      restaurant_id, inventory_item_id, event_type, quantity, canonical_unit,
      effective_at, actor_user_id, source, source_reference,
      client_event_id, idempotency_key, reason_code, metadata
    ) values (
      'c0000000-0000-4000-8000-00000000000a',
      'c0000000-0000-4000-8000-000000000091',
      'adjustment', 1, 'g', now(),
      'c1111111-1111-4111-8111-11111111111a',
      'operator_adjustment', null,
      E'\tclient-padded-tab-1\n', 'idem-padded-tab-ok-1',
      null, '{}'::jsonb
    )
  $sql$),
  'Inventory event client event id must be non-blank and unpadded',
  'direct insert rejects tab/newline-padded client_event_id'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'c1111111-1111-4111-8111-11111111111a', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is(
  pg_temp.error_of($sql$
    select public.record_inventory_event(
      'c0000000-0000-4000-8000-00000000000a',
      'c0000000-0000-4000-8000-000000000091',
      'adjustment', 1, 'g', now(), 'operator_adjustment',
      '  client-padded-rpc-1  ', '  idem-padded-rpc-1  ',
      null, null, null, '{}'::jsonb
    )
  $sql$),
  null,
  'RPC padded identity keys still trim and record'
);

select is(
  (select client_event_id from public.inventory_events
    where client_event_id = 'client-padded-rpc-1'),
  'client-padded-rpc-1',
  'RPC padded client_event_id stores the trimmed identity'
);

select is(
  (select idempotency_key from public.inventory_events
    where client_event_id = 'client-padded-rpc-1'),
  'idem-padded-rpc-1',
  'RPC padded idempotency_key stores the trimmed identity'
);

reset role;

select is(
  pg_temp.error_of($sql$
    insert into public.inventory_events (
      restaurant_id, inventory_item_id, event_type, quantity, canonical_unit,
      effective_at, actor_user_id, source, source_reference,
      client_event_id, idempotency_key, reason_code, metadata
    ) values (
      'c0000000-0000-4000-8000-00000000000a',
      'c0000000-0000-4000-8000-000000000091',
      'adjustment', 1, 'g', now(),
      'c1111111-1111-4111-8111-11111111111a',
      'operator_adjustment', null,
      'client-padded-ok-1', 'idem-padded-ok-1',
      null, '{}'::jsonb
    )
  $sql$),
  null,
  'direct insert accepts trimmed identity keys'
);

select is(
  (select client_event_id from public.inventory_events
    where client_event_id = 'client-padded-ok-1'),
  'client-padded-ok-1',
  'trimmed client_event_id is stored unchanged'
);

select is(
  (select idempotency_key from public.inventory_events
    where client_event_id = 'client-padded-ok-1'),
  'idem-padded-ok-1',
  'trimmed idempotency_key is stored unchanged'
);

select * from finish();
rollback;
