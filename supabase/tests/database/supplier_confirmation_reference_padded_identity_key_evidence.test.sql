create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' supplier_confirmation_reference_padded_identity_key_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(11);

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
  ('e1111111-1111-4111-8111-11111111111e', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-confirmation-reference-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('e0000000-0000-4000-8000-00000000000e', 'Padded Confirmation Reference Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('e0000000-0000-4000-8000-00000000000e', 'e1111111-1111-4111-8111-11111111111e', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('e0000000-0000-4000-8000-000000000090', 'e0000000-0000-4000-8000-00000000000e', 'Evidence Produce', 'evidence produce');

insert into public.supplier_orders (
  id, restaurant_id, supplier_id, supplier_name, order_message, status, delivery_date
) values
  (
    'e0000000-0000-4000-8000-000000000201',
    'e0000000-0000-4000-8000-00000000000e',
    'e0000000-0000-4000-8000-000000000090',
    'Evidence Produce',
    'Padded confirmation reference fixture',
    'sent',
    current_date + 1
  );

select has_function(
  'private',
  'enforce_supplier_confirmation_reference_padded_identity_key_evidence',
  'padded supplier confirmation reference identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_order_confirmations (
      restaurant_id, supplier_order_id, confirmation_status,
      confirmation_reference, received_at, source, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000201',
      'acknowledged',
      '  square-confirmation-padded-1  ',
      now(), 'square_webhook',
      'supplier-confirmation-reference-padded-1'
    )
  $sql$),
  'Supplier confirmation reference must be unpadded',
  'direct insert rejects padded confirmation_reference'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_order_confirmations (
      restaurant_id, supplier_order_id, confirmation_status,
      confirmation_reference, received_at, source, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000201',
      'acknowledged',
      E'\tsquare-confirmation-padded-tab-1\n',
      now(), 'square_webhook',
      'supplier-confirmation-reference-padded-tab-1'
    )
  $sql$),
  'Supplier confirmation reference must be unpadded',
  'direct insert rejects tab/newline-padded confirmation_reference'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_order_confirmations (
      restaurant_id, supplier_order_id, confirmation_status,
      confirmation_reference, received_at, source, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000201',
      'acknowledged',
      'square-confirmation-ok-1',
      now(), 'square_webhook',
      'supplier-confirmation-reference-ok-1'
    )
  $sql$),
  null,
  'direct insert accepts trimmed confirmation_reference'
);

select is(
  (select confirmation_reference from public.supplier_order_confirmations
    where idempotency_key = 'supplier-confirmation-reference-ok-1'),
  'square-confirmation-ok-1',
  'trimmed confirmation_reference is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_order_confirmations (
      restaurant_id, supplier_order_id, confirmation_status,
      confirmation_reference, received_at, source, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000201',
      'acknowledged',
      null,
      now(), 'square_webhook',
      'supplier-confirmation-reference-null-1'
    )
  $sql$),
  null,
  'direct insert accepts null confirmation_reference'
);

set local role service_role;
select is(
  pg_temp.error_of($sql$
    select public.service_record_supplier_confirmation(
      'e1111111-1111-4111-8111-11111111111e',
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000201',
      'acknowledged',
      '  square-confirmation-rpc-1  ',
      now() + interval '1 day',
      '{"deliveryWindow":"morning"}'::jsonb,
      'square_webhook',
      'supplier-confirmation-reference-rpc-1'
    )
  $sql$),
  null,
  'RPC padded confirmation_reference still trims and records'
);

select is(
  (select confirmation_reference from public.supplier_order_confirmations
    where idempotency_key = 'supplier-confirmation-reference-rpc-1'),
  'square-confirmation-rpc-1',
  'RPC padded confirmation_reference stores the trimmed identity'
);
reset role;

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_order_confirmations (
      restaurant_id, supplier_order_id, confirmation_status,
      confirmation_reference, received_at, source, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000201',
      'acknowledged',
      '  square-confirmation-ok-1  ',
      now(), 'square_webhook',
      'supplier-confirmation-reference-twin-1'
    )
  $sql$),
  'Supplier confirmation reference must be unpadded',
  'padded twin of an existing trimmed confirmation_reference is rejected by shape'
);

select is(
  (select count(*)::integer from public.supplier_order_confirmations
    where restaurant_id = 'e0000000-0000-4000-8000-00000000000e'
      and btrim(coalesce(confirmation_reference, '')) = 'square-confirmation-ok-1'),
  1,
  'only the trimmed confirmation_reference exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_order_confirmations (
      restaurant_id, supplier_order_id, confirmation_status,
      confirmation_reference, received_at, source, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000201',
      'acknowledged',
      '   ',
      now(), 'square_webhook',
      'supplier-confirmation-reference-whitespace-1'
    )
  $sql$),
  'Supplier confirmation reference must be unpadded',
  'direct insert rejects whitespace-only confirmation_reference'
);

select * from finish();
rollback;
