create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' supplier_email_delivery_rfc_message_padded_identity_key_evidence.test.sql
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
  ('a1111111-1111-4111-8111-11111111111a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-supplier-email-delivery-rfc-message-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('a0000000-0000-4000-8000-00000000000a', 'Padded Supplier Email Delivery RFC Message Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('a0000000-0000-4000-8000-00000000000a', 'a1111111-1111-4111-8111-11111111111a', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('a0000000-0000-4000-8000-000000000301', 'a0000000-0000-4000-8000-00000000000a', 'Padded RFC Produce', 'padded rfc produce');

insert into public.supplier_orders (
  id, restaurant_id, supplier_id, supplier_name, order_message, status, delivery_date
) values
  ('a0000000-0000-4000-8000-000000000501', 'a0000000-0000-4000-8000-00000000000a',
   'a0000000-0000-4000-8000-000000000301', 'Padded RFC Produce',
   'Padded RFC reject order', 'draft', current_date + 1),
  ('a0000000-0000-4000-8000-000000000502', 'a0000000-0000-4000-8000-00000000000a',
   'a0000000-0000-4000-8000-000000000301', 'Padded RFC Produce',
   'Tab padded RFC reject order', 'draft', current_date + 1),
  ('a0000000-0000-4000-8000-000000000503', 'a0000000-0000-4000-8000-00000000000a',
   'a0000000-0000-4000-8000-000000000301', 'Padded RFC Produce',
   'Trimmed RFC accept order', 'draft', current_date + 1),
  ('a0000000-0000-4000-8000-000000000504', 'a0000000-0000-4000-8000-00000000000a',
   'a0000000-0000-4000-8000-000000000301', 'Padded RFC Produce',
   'Update RFC order', 'draft', current_date + 1),
  ('a0000000-0000-4000-8000-000000000505', 'a0000000-0000-4000-8000-00000000000a',
   'a0000000-0000-4000-8000-000000000301', 'Padded RFC Produce',
   'Padded twin RFC order', 'draft', current_date + 1),
  ('a0000000-0000-4000-8000-000000000506', 'a0000000-0000-4000-8000-00000000000a',
   'a0000000-0000-4000-8000-000000000301', 'Padded RFC Produce',
   'Whitespace RFC reject order', 'draft', current_date + 1);

-- Seed a sending claim used only by the UPDATE assertions below.
insert into private.supplier_email_deliveries (
  id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
  claim_token, status, rfc_message_id
) values (
  'a0000000-0000-4000-8000-000000000604',
  'a0000000-0000-4000-8000-00000000000a',
  'a0000000-0000-4000-8000-000000000504',
  'a1111111-1111-4111-8111-11111111111a',
  'a0000000-0000-4000-8000-000000000504',
  'a0000000-0000-4000-8000-000000000704',
  'sending',
  '<update-rfc-base@mise.test>'
);

select has_function(
  'private',
  'enforce_supplier_email_delivery_rfc_message_padded_identity_key_evidence',
  'padded supplier email delivery rfc_message_id identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into private.supplier_email_deliveries (
      id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
      claim_token, status, rfc_message_id
    ) values (
      'a0000000-0000-4000-8000-000000000601',
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000501',
      'a1111111-1111-4111-8111-11111111111a',
      'a0000000-0000-4000-8000-000000000501',
      'a0000000-0000-4000-8000-000000000701',
      'sending',
      '  <padded-rfc-1@mise.test>  '
    )
  $sql$),
  'Supplier email delivery RFC message id must be unpadded',
  'direct insert rejects padded rfc_message_id'
);

select is(
  pg_temp.error_of($sql$
    insert into private.supplier_email_deliveries (
      id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
      claim_token, status, rfc_message_id
    ) values (
      'a0000000-0000-4000-8000-000000000602',
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000502',
      'a1111111-1111-4111-8111-11111111111a',
      'a0000000-0000-4000-8000-000000000502',
      'a0000000-0000-4000-8000-000000000702',
      'sending',
      E'\t<padded-rfc-2@mise.test>\n'
    )
  $sql$),
  'Supplier email delivery RFC message id must be unpadded',
  'direct insert rejects tab/newline-padded rfc_message_id'
);

select is(
  pg_temp.error_of($sql$
    insert into private.supplier_email_deliveries (
      id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
      claim_token, status, rfc_message_id
    ) values (
      'a0000000-0000-4000-8000-000000000603',
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000503',
      'a1111111-1111-4111-8111-11111111111a',
      'a0000000-0000-4000-8000-000000000503',
      'a0000000-0000-4000-8000-000000000703',
      'sending',
      '<trimmed-rfc-3@mise.test>'
    )
  $sql$),
  null,
  'direct insert accepts trimmed rfc_message_id'
);

select is(
  (select rfc_message_id from private.supplier_email_deliveries
    where id = 'a0000000-0000-4000-8000-000000000603'),
  '<trimmed-rfc-3@mise.test>',
  'trimmed rfc_message_id is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into private.supplier_email_deliveries (
      id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
      claim_token, status, rfc_message_id
    ) values (
      'a0000000-0000-4000-8000-000000000605',
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000505',
      'a1111111-1111-4111-8111-11111111111a',
      'a0000000-0000-4000-8000-000000000505',
      'a0000000-0000-4000-8000-000000000705',
      'sending',
      '  <trimmed-rfc-3@mise.test>  '
    )
  $sql$),
  'Supplier email delivery RFC message id must be unpadded',
  'padded twin of an existing trimmed rfc_message_id is rejected by shape'
);

select is(
  (select count(*)::integer from private.supplier_email_deliveries
    where btrim(rfc_message_id) = '<trimmed-rfc-3@mise.test>'),
  1,
  'only the trimmed rfc_message_id exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into private.supplier_email_deliveries (
      id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
      claim_token, status, rfc_message_id
    ) values (
      'a0000000-0000-4000-8000-000000000606',
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000506',
      'a1111111-1111-4111-8111-11111111111a',
      'a0000000-0000-4000-8000-000000000506',
      'a0000000-0000-4000-8000-000000000706',
      'sending',
      '      '
    )
  $sql$),
  'Supplier email delivery RFC message id must be unpadded',
  'direct insert rejects whitespace-only rfc_message_id before length CHECK'
);

select is(
  pg_temp.error_of($sql$
    update private.supplier_email_deliveries
    set rfc_message_id = '  <update-rfc-padded@mise.test>  '
    where id = 'a0000000-0000-4000-8000-000000000604'
  $sql$),
  'Supplier email delivery RFC message id must be unpadded',
  'direct update rejects padded rfc_message_id'
);

select is(
  pg_temp.error_of($sql$
    update private.supplier_email_deliveries
    set rfc_message_id = '<update-rfc-trimmed@mise.test>'
    where id = 'a0000000-0000-4000-8000-000000000604'
  $sql$),
  null,
  'direct update accepts trimmed rfc_message_id'
);

select * from finish();
rollback;
