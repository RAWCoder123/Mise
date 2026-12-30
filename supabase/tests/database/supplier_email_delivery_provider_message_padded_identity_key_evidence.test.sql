create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' supplier_email_delivery_provider_message_padded_identity_key_evidence.test.sql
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
  ('f1111111-1111-4111-8111-11111111111f', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-supplier-email-delivery-provider-message-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('f0000000-0000-4000-8000-00000000000f', 'Padded Supplier Email Delivery Provider Message Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('f0000000-0000-4000-8000-00000000000f', 'f1111111-1111-4111-8111-11111111111f', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('f0000000-0000-4000-8000-000000000301', 'f0000000-0000-4000-8000-00000000000f', 'Padded Delivery Produce', 'padded delivery produce');

insert into public.supplier_orders (
  id, restaurant_id, supplier_id, supplier_name, order_message, status, delivery_date
) values
  ('f0000000-0000-4000-8000-000000000501', 'f0000000-0000-4000-8000-00000000000f',
   'f0000000-0000-4000-8000-000000000301', 'Padded Delivery Produce',
   'Padded delivery reject order', 'draft', current_date + 1),
  ('f0000000-0000-4000-8000-000000000502', 'f0000000-0000-4000-8000-00000000000f',
   'f0000000-0000-4000-8000-000000000301', 'Padded Delivery Produce',
   'Tab padded delivery reject order', 'draft', current_date + 1),
  ('f0000000-0000-4000-8000-000000000503', 'f0000000-0000-4000-8000-00000000000f',
   'f0000000-0000-4000-8000-000000000301', 'Padded Delivery Produce',
   'Trimmed delivery accept order', 'draft', current_date + 1),
  ('f0000000-0000-4000-8000-000000000504', 'f0000000-0000-4000-8000-00000000000f',
   'f0000000-0000-4000-8000-000000000301', 'Padded Delivery Produce',
   'Null delivery sending accept order', 'draft', current_date + 1),
  ('f0000000-0000-4000-8000-000000000505', 'f0000000-0000-4000-8000-00000000000f',
   'f0000000-0000-4000-8000-000000000301', 'Padded Delivery Produce',
   'Padded twin delivery order', 'draft', current_date + 1),
  ('f0000000-0000-4000-8000-000000000506', 'f0000000-0000-4000-8000-00000000000f',
   'f0000000-0000-4000-8000-000000000301', 'Padded Delivery Produce',
   'Whitespace delivery reject order', 'draft', current_date + 1);

select has_function(
  'private',
  'enforce_supplier_email_delivery_provider_message_padded_identity_key_evidence',
  'padded supplier email delivery provider_message_id identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into private.supplier_email_deliveries (
      id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
      claim_token, status, rfc_message_id, provider_message_id, provider_accepted_at
    ) values (
      'f0000000-0000-4000-8000-000000000601',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000501',
      'f1111111-1111-4111-8111-11111111111f',
      'f0000000-0000-4000-8000-000000000501',
      'f0000000-0000-4000-8000-000000000701',
      'sent',
      '<padded-delivery-1@mise.test>',
      '  gmail-delivery-msg-padded-1  ',
      now()
    )
  $sql$),
  'Supplier email delivery provider message id must be unpadded',
  'direct insert rejects padded provider_message_id'
);

select is(
  pg_temp.error_of($sql$
    insert into private.supplier_email_deliveries (
      id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
      claim_token, status, rfc_message_id, provider_message_id, provider_accepted_at
    ) values (
      'f0000000-0000-4000-8000-000000000602',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000502',
      'f1111111-1111-4111-8111-11111111111f',
      'f0000000-0000-4000-8000-000000000502',
      'f0000000-0000-4000-8000-000000000702',
      'sent',
      '<padded-delivery-2@mise.test>',
      E'\tgmail-delivery-msg-padded-2\n',
      now()
    )
  $sql$),
  'Supplier email delivery provider message id must be unpadded',
  'direct insert rejects tab/newline-padded provider_message_id'
);

select is(
  pg_temp.error_of($sql$
    insert into private.supplier_email_deliveries (
      id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
      claim_token, status, rfc_message_id, provider_message_id, provider_accepted_at
    ) values (
      'f0000000-0000-4000-8000-000000000603',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000503',
      'f1111111-1111-4111-8111-11111111111f',
      'f0000000-0000-4000-8000-000000000503',
      'f0000000-0000-4000-8000-000000000703',
      'sent',
      '<padded-delivery-3@mise.test>',
      'gmail-delivery-msg-trimmed-3',
      now()
    )
  $sql$),
  null,
  'direct insert accepts trimmed provider_message_id'
);

select is(
  (select provider_message_id from private.supplier_email_deliveries
    where id = 'f0000000-0000-4000-8000-000000000603'),
  'gmail-delivery-msg-trimmed-3',
  'trimmed provider_message_id is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into private.supplier_email_deliveries (
      id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
      claim_token, status, rfc_message_id, provider_message_id, provider_accepted_at
    ) values (
      'f0000000-0000-4000-8000-000000000604',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000504',
      'f1111111-1111-4111-8111-11111111111f',
      'f0000000-0000-4000-8000-000000000504',
      'f0000000-0000-4000-8000-000000000704',
      'sending',
      '<padded-delivery-4@mise.test>',
      null,
      null
    )
  $sql$),
  null,
  'direct insert accepts null provider_message_id on sending claim'
);

select is(
  pg_temp.error_of($sql$
    insert into private.supplier_email_deliveries (
      id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
      claim_token, status, rfc_message_id, provider_message_id, provider_accepted_at
    ) values (
      'f0000000-0000-4000-8000-000000000605',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000505',
      'f1111111-1111-4111-8111-11111111111f',
      'f0000000-0000-4000-8000-000000000505',
      'f0000000-0000-4000-8000-000000000705',
      'sent',
      '<padded-delivery-5@mise.test>',
      '  gmail-delivery-msg-trimmed-3  ',
      now()
    )
  $sql$),
  'Supplier email delivery provider message id must be unpadded',
  'padded twin of an existing trimmed provider_message_id is rejected by shape'
);

select is(
  (select count(*)::integer from private.supplier_email_deliveries
    where btrim(coalesce(provider_message_id, '')) = 'gmail-delivery-msg-trimmed-3'),
  1,
  'only the trimmed provider_message_id exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into private.supplier_email_deliveries (
      id, restaurant_id, supplier_order_id, actor_user_id, idempotency_key,
      claim_token, status, rfc_message_id, provider_message_id, provider_accepted_at
    ) values (
      'f0000000-0000-4000-8000-000000000606',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000506',
      'f1111111-1111-4111-8111-11111111111f',
      'f0000000-0000-4000-8000-000000000506',
      'f0000000-0000-4000-8000-000000000706',
      'sent',
      '<padded-delivery-6@mise.test>',
      '   ',
      now()
    )
  $sql$),
  'Supplier email delivery provider message id must be unpadded',
  'direct insert rejects whitespace-only provider_message_id before length CHECK'
);

select is(
  pg_temp.error_of($sql$
    update private.supplier_email_deliveries
    set status = 'sent',
        provider_message_id = '  gmail-delivery-msg-update-padded  ',
        provider_accepted_at = now()
    where id = 'f0000000-0000-4000-8000-000000000604'
  $sql$),
  'Supplier email delivery provider message id must be unpadded',
  'direct update rejects padded provider_message_id on sending finalize path'
);

select is(
  pg_temp.error_of($sql$
    update private.supplier_email_deliveries
    set status = 'sent',
        provider_message_id = 'gmail-delivery-msg-update-trimmed-4',
        provider_accepted_at = now()
    where id = 'f0000000-0000-4000-8000-000000000604'
  $sql$),
  null,
  'direct update accepts trimmed provider_message_id on sending finalize path'
);

select * from finish();
rollback;
