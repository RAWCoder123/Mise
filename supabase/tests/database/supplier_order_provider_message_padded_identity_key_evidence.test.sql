create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' supplier_order_provider_message_padded_identity_key_evidence.test.sql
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
  ('e1111111-1111-4111-8111-11111111111f', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-supplier-order-provider-message-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('e0000000-0000-4000-8000-00000000000f', 'Padded Supplier Order Provider Message Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('e0000000-0000-4000-8000-00000000000f', 'e1111111-1111-4111-8111-11111111111f', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('e0000000-0000-4000-8000-000000000301', 'e0000000-0000-4000-8000-00000000000f', 'Padded Message Produce', 'padded message produce');

select has_function(
  'private',
  'enforce_supplier_order_provider_message_padded_identity_key_evidence',
  'padded supplier order provider_message_id identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      id, restaurant_id, supplier_id, supplier_name, order_message, status,
      delivery_date, email_provider, provider_message_id, sent_at, sent_by_user_id
    ) values (
      'e0000000-0000-4000-8000-000000000501',
      'e0000000-0000-4000-8000-00000000000f',
      'e0000000-0000-4000-8000-000000000301',
      'Padded Message Produce',
      'Padded provider message reject',
      'sent',
      current_date + 1,
      'gmail',
      '  gmail-msg-padded-1  ',
      now(),
      'e1111111-1111-4111-8111-11111111111f'
    )
  $sql$),
  'Supplier order provider message id must be unpadded',
  'direct insert rejects padded provider_message_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      id, restaurant_id, supplier_id, supplier_name, order_message, status,
      delivery_date, email_provider, provider_message_id, sent_at, sent_by_user_id
    ) values (
      'e0000000-0000-4000-8000-000000000502',
      'e0000000-0000-4000-8000-00000000000f',
      'e0000000-0000-4000-8000-000000000301',
      'Padded Message Produce',
      'Tab padded provider message reject',
      'sent',
      current_date + 1,
      'gmail',
      E'\tgmail-msg-padded-2\n',
      now(),
      'e1111111-1111-4111-8111-11111111111f'
    )
  $sql$),
  'Supplier order provider message id must be unpadded',
  'direct insert rejects tab/newline-padded provider_message_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      id, restaurant_id, supplier_id, supplier_name, order_message, status,
      delivery_date, email_provider, provider_message_id, sent_at, sent_by_user_id
    ) values (
      'e0000000-0000-4000-8000-000000000503',
      'e0000000-0000-4000-8000-00000000000f',
      'e0000000-0000-4000-8000-000000000301',
      'Padded Message Produce',
      'Trimmed provider message accept',
      'sent',
      current_date + 1,
      'gmail',
      'gmail-msg-trimmed-3',
      now(),
      'e1111111-1111-4111-8111-11111111111f'
    )
  $sql$),
  null,
  'direct insert accepts trimmed provider_message_id'
);

select is(
  (select provider_message_id from public.supplier_orders
    where id = 'e0000000-0000-4000-8000-000000000503'),
  'gmail-msg-trimmed-3',
  'trimmed provider_message_id is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      id, restaurant_id, supplier_id, supplier_name, order_message, status,
      delivery_date, email_provider, provider_message_id, sent_at, sent_by_user_id
    ) values (
      'e0000000-0000-4000-8000-000000000504',
      'e0000000-0000-4000-8000-00000000000f',
      'e0000000-0000-4000-8000-000000000301',
      'Padded Message Produce',
      'Null provider message draft accept',
      'draft',
      current_date + 1,
      null,
      null,
      null,
      null
    )
  $sql$),
  null,
  'direct insert accepts null provider_message_id on draft'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      id, restaurant_id, supplier_id, supplier_name, order_message, status,
      delivery_date, email_provider, provider_message_id, sent_at, sent_by_user_id
    ) values (
      'e0000000-0000-4000-8000-000000000505',
      'e0000000-0000-4000-8000-00000000000f',
      'e0000000-0000-4000-8000-000000000301',
      'Padded Message Produce',
      'Padded twin provider message',
      'sent',
      current_date + 1,
      'gmail',
      '  gmail-msg-trimmed-3  ',
      now(),
      'e1111111-1111-4111-8111-11111111111f'
    )
  $sql$),
  'Supplier order provider message id must be unpadded',
  'padded twin of an existing trimmed provider_message_id is rejected by shape'
);

select is(
  (select count(*)::integer from public.supplier_orders
    where restaurant_id = 'e0000000-0000-4000-8000-00000000000f'
      and email_provider = 'gmail'
      and btrim(coalesce(provider_message_id, '')) = 'gmail-msg-trimmed-3'),
  1,
  'only the trimmed provider_message_id exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      id, restaurant_id, supplier_id, supplier_name, order_message, status,
      delivery_date, email_provider, provider_message_id, sent_at, sent_by_user_id
    ) values (
      'e0000000-0000-4000-8000-000000000506',
      'e0000000-0000-4000-8000-00000000000f',
      'e0000000-0000-4000-8000-000000000301',
      'Padded Message Produce',
      'Whitespace provider message reject',
      'sent',
      current_date + 1,
      'gmail',
      '   ',
      now(),
      'e1111111-1111-4111-8111-11111111111f'
    )
  $sql$),
  'Supplier order provider message id must be unpadded',
  'direct insert rejects whitespace-only provider_message_id before length CHECK'
);

select is(
  pg_temp.error_of($sql$
    update public.supplier_orders
    set provider_message_id = '  gmail-msg-update-padded  '
    where id = 'e0000000-0000-4000-8000-000000000504'
  $sql$),
  'Supplier order provider message id must be unpadded',
  'direct update rejects padded provider_message_id on draft finalize path'
);

select is(
  pg_temp.error_of($sql$
    update public.supplier_orders
    set status = 'sent',
        email_provider = 'gmail',
        provider_message_id = 'gmail-msg-update-trimmed-4',
        sent_at = now(),
        sent_by_user_id = 'e1111111-1111-4111-8111-11111111111f'
    where id = 'e0000000-0000-4000-8000-000000000504'
  $sql$),
  null,
  'direct update accepts trimmed provider_message_id on draft finalize path'
);

select * from finish();
rollback;
