create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' supplier_confirmation_padded_identity_key_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(8);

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
  ('c1111111-1111-4111-8111-11111111111c', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-confirmation-identity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('c0000000-0000-4000-8000-00000000000c', 'Padded Confirmation Identity Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('c0000000-0000-4000-8000-00000000000c', 'c1111111-1111-4111-8111-11111111111c', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('c0000000-0000-4000-8000-000000000090', 'c0000000-0000-4000-8000-00000000000c', 'Evidence Produce', 'evidence produce');

insert into public.supplier_orders (
  id, restaurant_id, supplier_id, supplier_name, order_message, status, delivery_date
) values
  (
    'c0000000-0000-4000-8000-000000000201',
    'c0000000-0000-4000-8000-00000000000c',
    'c0000000-0000-4000-8000-000000000090',
    'Evidence Produce',
    'Padded identity confirmation fixture',
    'sent',
    current_date + 1
  );

select has_function(
  'private',
  'enforce_supplier_confirmation_padded_identity_key_evidence',
  'padded supplier confirmation identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_order_confirmations (
      restaurant_id, supplier_order_id, confirmation_status,
      received_at, source, idempotency_key
    ) values (
      'c0000000-0000-4000-8000-00000000000c',
      'c0000000-0000-4000-8000-000000000201',
      'acknowledged', now(), 'square_webhook',
      '  supplier-confirmation-padded-space-1  '
    )
  $sql$),
  'Supplier confirmation idempotency key must be non-blank and unpadded',
  'direct insert rejects padded idempotency_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_order_confirmations (
      restaurant_id, supplier_order_id, confirmation_status,
      received_at, source, idempotency_key
    ) values (
      'c0000000-0000-4000-8000-00000000000c',
      'c0000000-0000-4000-8000-000000000201',
      'acknowledged', now(), 'square_webhook',
      E'\tsupplier-confirmation-padded-tab-1\n'
    )
  $sql$),
  'Supplier confirmation idempotency key must be non-blank and unpadded',
  'direct insert rejects tab/newline-padded idempotency_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_order_confirmations (
      restaurant_id, supplier_order_id, confirmation_status,
      confirmation_reference, received_at, source, idempotency_key
    ) values (
      'c0000000-0000-4000-8000-00000000000c',
      'c0000000-0000-4000-8000-000000000201',
      'acknowledged', 'square-confirmation-ok-1', now(), 'square_webhook',
      'supplier-confirmation-padded-ok-1'
    )
  $sql$),
  null,
  'direct insert accepts trimmed identity keys'
);

select is(
  (select idempotency_key from public.supplier_order_confirmations
    where idempotency_key = 'supplier-confirmation-padded-ok-1'),
  'supplier-confirmation-padded-ok-1',
  'trimmed idempotency_key is stored unchanged'
);

select is(
  (select confirmation_reference from public.supplier_order_confirmations
    where idempotency_key = 'supplier-confirmation-padded-ok-1'),
  'square-confirmation-ok-1',
  'trimmed identity row retains confirmation_reference'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_order_confirmations (
      restaurant_id, supplier_order_id, confirmation_status,
      received_at, source, idempotency_key
    ) values (
      'c0000000-0000-4000-8000-00000000000c',
      'c0000000-0000-4000-8000-000000000201',
      'acknowledged', now(), 'square_webhook',
      '  supplier-confirmation-padded-ok-1  '
    )
  $sql$),
  'Supplier confirmation idempotency key must be non-blank and unpadded',
  'padded twin of an existing trimmed key is rejected by shape, not uniqueness'
);

select is(
  (select count(*)::integer from public.supplier_order_confirmations
    where restaurant_id = 'c0000000-0000-4000-8000-00000000000c'
      and btrim(idempotency_key) = 'supplier-confirmation-padded-ok-1'),
  1,
  'only the trimmed identity exists after padded twin is rejected'
);

select * from finish();
rollback;
