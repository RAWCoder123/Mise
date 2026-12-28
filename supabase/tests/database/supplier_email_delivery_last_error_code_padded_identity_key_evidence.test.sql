create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' supplier_email_delivery_last_error_code_padded_identity_key_evidence.test.sql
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
  ('e2111111-1111-4111-8111-11111111111e', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-supplier-email-delivery-last-error-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('e2000000-0000-4000-8000-00000000000e', 'Padded Supplier Email Delivery Last Error Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('e2000000-0000-4000-8000-00000000000e', 'e2111111-1111-4111-8111-11111111111e', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('e2000000-0000-4000-8000-000000000301', 'e2000000-0000-4000-8000-00000000000e', 'Padded Last Error Produce', 'padded last error produce');

insert into public.supplier_orders (
  id, restaurant_id, supplier_id, supplier_name, order_message, status, delivery_date
) values
  ('e2000000-0000-4000-8000-000000000501', 'e2000000-0000-4000-8000-00000000000e',
   'e2000000-0000-4000-8000-000000000301', 'Padded Last Error Produce',
   'Padded last error reject order', 'draft', current_date + 1),
  ('e2000000-0000-4000-8000-000000000502', 'e2000000-0000-4000-8000-00000000000e',
   'e2000000-0000-4000-8000-000000000301', 'Padded Last Error Produce',
   'Tab padded last error reject order', 'draft', current_date + 1),
  ('e2000000-0000-4000-8000-000000000503', 'e2000000-0000-4000-8000-00000000000e',
   'e2000000-0000-4000-8000-000000000301', 'Padded Last Error Produce',
   'Trimmed last error accept order', 'draft', current_date + 1),
  ('e2000000-0000-4000-8000-000000000504', 'e2000000-0000-4000-8000-00000000000e',
   'e2000000-0000-4000-8000-000000000301', 'Padded Last Error Produce',
   'Null last error sending accept order', 'draft', current_date + 1),
  ('e2000000-0000-4000-8000-000000000505', 'e2000000-0000-4000-8000-00000000000e',
   'e2000000-0000-4000-8000-000000000301', 'Padded Last Error Produce',
   'Padded twin last error order', 'draft', current_date + 1),
  ('e2000000-0000-4000-8000-000000000506', 'e2000000-0000-4000-8000-00000000000e',
   'e2000000-0000-4000-8000-000000000301', 'Padded Last Error Produce',
   'Whitespace last error reject order', 'draft', current_date + 1);

select has_function(
  'private',
  'enforce_supplier_email_delivery_last_error_code_padded_identity_key_evidence',
  'padded supplier email delivery last_error_code identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into private.supplier_email_deliveries (
      id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
      claim_token, status, rfc_message_id, last_error_code
    ) values (
      'e2000000-0000-4000-8000-000000000601',
      'e2000000-0000-4000-8000-00000000000e',
      'e2000000-0000-4000-8000-000000000501',
      'e2111111-1111-4111-8111-11111111111e',
      'e2000000-0000-4000-8000-000000000501',
      'e2000000-0000-4000-8000-000000000701',
      'failed',
      '<padded-last-error-1@mise.test>',
      '  stale_send_claim  '
    )
  $sql$),
  'Supplier email delivery last error code must be unpadded',
  'direct insert rejects padded last_error_code'
);

select is(
  pg_temp.error_of($sql$
    insert into private.supplier_email_deliveries (
      id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
      claim_token, status, rfc_message_id, last_error_code
    ) values (
      'e2000000-0000-4000-8000-000000000602',
      'e2000000-0000-4000-8000-00000000000e',
      'e2000000-0000-4000-8000-000000000502',
      'e2111111-1111-4111-8111-11111111111e',
      'e2000000-0000-4000-8000-000000000502',
      'e2000000-0000-4000-8000-000000000702',
      'failed',
      '<padded-last-error-2@mise.test>',
      E'\tstale_send_claim\n'
    )
  $sql$),
  'Supplier email delivery last error code must be unpadded',
  'direct insert rejects tab/newline-padded last_error_code'
);

select is(
  pg_temp.error_of($sql$
    insert into private.supplier_email_deliveries (
      id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
      claim_token, status, rfc_message_id, last_error_code
    ) values (
      'e2000000-0000-4000-8000-000000000603',
      'e2000000-0000-4000-8000-00000000000e',
      'e2000000-0000-4000-8000-000000000503',
      'e2111111-1111-4111-8111-11111111111e',
      'e2000000-0000-4000-8000-000000000503',
      'e2000000-0000-4000-8000-000000000703',
      'failed',
      '<padded-last-error-3@mise.test>',
      'stale_send_claim'
    )
  $sql$),
  null,
  'direct insert accepts trimmed last_error_code'
);

select is(
  (select last_error_code from private.supplier_email_deliveries
    where id = 'e2000000-0000-4000-8000-000000000603'),
  'stale_send_claim',
  'trimmed last_error_code is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into private.supplier_email_deliveries (
      id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
      claim_token, status, rfc_message_id, last_error_code
    ) values (
      'e2000000-0000-4000-8000-000000000604',
      'e2000000-0000-4000-8000-00000000000e',
      'e2000000-0000-4000-8000-000000000504',
      'e2111111-1111-4111-8111-11111111111e',
      'e2000000-0000-4000-8000-000000000504',
      'e2000000-0000-4000-8000-000000000704',
      'sending',
      '<padded-last-error-4@mise.test>',
      null
    )
  $sql$),
  null,
  'direct insert accepts null last_error_code on sending claim'
);

select is(
  pg_temp.error_of($sql$
    insert into private.supplier_email_deliveries (
      id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
      claim_token, status, rfc_message_id, last_error_code
    ) values (
      'e2000000-0000-4000-8000-000000000605',
      'e2000000-0000-4000-8000-00000000000e',
      'e2000000-0000-4000-8000-000000000505',
      'e2111111-1111-4111-8111-11111111111e',
      'e2000000-0000-4000-8000-000000000505',
      'e2000000-0000-4000-8000-000000000705',
      'unknown',
      '<padded-last-error-5@mise.test>',
      '  stale_send_claim  '
    )
  $sql$),
  'Supplier email delivery last error code must be unpadded',
  'padded twin of an existing trimmed last_error_code is rejected by shape'
);

select is(
  (select count(*)::integer from private.supplier_email_deliveries
    where btrim(coalesce(last_error_code, '')) = 'stale_send_claim'),
  1,
  'only the trimmed last_error_code exists after padded twin is rejected'
);

-- Soft-seq note: tip already has supplier_email_delivery_failure_evidence
-- (#1652 / #184x stack). A failed/unknown INSERT with whitespace-only
-- last_error_code is rejected first by that tip (alphabetical BEFORE trigger
-- order). Probe whitespace-only on status=sending so this suite still proves
-- the padded-identity guard without depending on failure-evidence ordering.
select is(
  pg_temp.error_of($sql$
    insert into private.supplier_email_deliveries (
      id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
      claim_token, status, rfc_message_id, last_error_code
    ) values (
      'e2000000-0000-4000-8000-000000000606',
      'e2000000-0000-4000-8000-00000000000e',
      'e2000000-0000-4000-8000-000000000506',
      'e2111111-1111-4111-8111-11111111111e',
      'e2000000-0000-4000-8000-000000000506',
      'e2000000-0000-4000-8000-000000000706',
      'sending',
      '<padded-last-error-6@mise.test>',
      '   '
    )
  $sql$),
  'Supplier email delivery last error code must be unpadded',
  'direct insert rejects whitespace-only last_error_code before length CHECK'
);

select is(
  pg_temp.error_of($sql$
    update private.supplier_email_deliveries
    set status = 'failed',
        last_error_code = '  gmail_send_failed  '
    where id = 'e2000000-0000-4000-8000-000000000604'
  $sql$),
  'Supplier email delivery last error code must be unpadded',
  'direct update rejects padded last_error_code'
);

select is(
  pg_temp.error_of($sql$
    update private.supplier_email_deliveries
    set status = 'failed',
        last_error_code = 'gmail_send_failed'
    where id = 'e2000000-0000-4000-8000-000000000604'
  $sql$),
  null,
  'direct update accepts trimmed last_error_code'
);

select * from finish();
rollback;
