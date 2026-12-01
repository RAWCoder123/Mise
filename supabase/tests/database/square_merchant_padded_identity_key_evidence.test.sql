create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' square_merchant_padded_identity_key_evidence.test.sql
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
  ('b1111111-1111-4111-8111-11111111111b', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-square-merchant-identity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('b0000000-0000-4000-8000-00000000000b', 'Padded Square Merchant Identity Kitchen A', 'Cafe', 'UTC'),
  ('b0000000-0000-4000-8000-00000000000c', 'Padded Square Merchant Identity Kitchen B', 'Cafe', 'UTC'),
  ('b0000000-0000-4000-8000-00000000000d', 'Padded Square Merchant Identity Kitchen C', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('b0000000-0000-4000-8000-00000000000b', 'b1111111-1111-4111-8111-11111111111b', 'manager', 'active'),
  ('b0000000-0000-4000-8000-00000000000c', 'b1111111-1111-4111-8111-11111111111b', 'manager', 'active'),
  ('b0000000-0000-4000-8000-00000000000d', 'b1111111-1111-4111-8111-11111111111b', 'manager', 'active');

insert into public.pos_integrations (id, restaurant_id, provider, status) values
  ('b0000000-0000-4000-8000-00000000010b', 'b0000000-0000-4000-8000-00000000000b', 'square', 'connected'),
  ('b0000000-0000-4000-8000-00000000010c', 'b0000000-0000-4000-8000-00000000000c', 'square', 'connected'),
  ('b0000000-0000-4000-8000-00000000010d', 'b0000000-0000-4000-8000-00000000000d', 'square', 'connected');

-- Seed a credential used only by the UPDATE assertions below.
insert into private.square_credentials (
  id, restaurant_id, pos_integration_id, merchant_id, refresh_token_secret_id,
  granted_scopes, connected_by_user_id
) values (
  'b0000000-0000-4000-8000-000000000604',
  'b0000000-0000-4000-8000-00000000000d',
  'b0000000-0000-4000-8000-00000000010d',
  'MLXXXXUPDATEBASE01',
  'b0000000-0000-4000-8000-000000000704',
  array['ORDERS_READ', 'ITEMS_READ', 'MERCHANT_PROFILE_READ']::text[],
  'b1111111-1111-4111-8111-11111111111b'
);

select has_function(
  'private',
  'enforce_square_merchant_padded_identity_key_evidence',
  'padded Square merchant identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into private.square_credentials (
      id, restaurant_id, pos_integration_id, merchant_id, refresh_token_secret_id,
      granted_scopes, connected_by_user_id
    ) values (
      'b0000000-0000-4000-8000-000000000601',
      'b0000000-0000-4000-8000-00000000000b',
      'b0000000-0000-4000-8000-00000000010b',
      '  MLXXXXPADDED01  ',
      'b0000000-0000-4000-8000-000000000701',
      array['ORDERS_READ', 'ITEMS_READ', 'MERCHANT_PROFILE_READ']::text[],
      'b1111111-1111-4111-8111-11111111111b'
    )
  $sql$),
  'Square credential merchant id must be unpadded',
  'direct insert rejects padded merchant_id'
);

select is(
  pg_temp.error_of($sql$
    insert into private.square_credentials (
      id, restaurant_id, pos_integration_id, merchant_id, refresh_token_secret_id,
      granted_scopes, connected_by_user_id
    ) values (
      'b0000000-0000-4000-8000-000000000602',
      'b0000000-0000-4000-8000-00000000000b',
      'b0000000-0000-4000-8000-00000000010b',
      E'\tMLXXXXPADDED02\n',
      'b0000000-0000-4000-8000-000000000702',
      array['ORDERS_READ', 'ITEMS_READ', 'MERCHANT_PROFILE_READ']::text[],
      'b1111111-1111-4111-8111-11111111111b'
    )
  $sql$),
  'Square credential merchant id must be unpadded',
  'direct insert rejects tab/newline-padded merchant_id'
);

select is(
  pg_temp.error_of($sql$
    insert into private.square_credentials (
      id, restaurant_id, pos_integration_id, merchant_id, refresh_token_secret_id,
      granted_scopes, connected_by_user_id
    ) values (
      'b0000000-0000-4000-8000-000000000603',
      'b0000000-0000-4000-8000-00000000000b',
      'b0000000-0000-4000-8000-00000000010b',
      'MLXXXXTRIMMED03',
      'b0000000-0000-4000-8000-000000000703',
      array['ORDERS_READ', 'ITEMS_READ', 'MERCHANT_PROFILE_READ']::text[],
      'b1111111-1111-4111-8111-11111111111b'
    )
  $sql$),
  null,
  'direct insert accepts trimmed merchant_id'
);

select is(
  (select merchant_id from private.square_credentials
    where id = 'b0000000-0000-4000-8000-000000000603'),
  'MLXXXXTRIMMED03',
  'trimmed merchant_id is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into private.square_credentials (
      id, restaurant_id, pos_integration_id, merchant_id, refresh_token_secret_id,
      granted_scopes, connected_by_user_id
    ) values (
      'b0000000-0000-4000-8000-000000000605',
      'b0000000-0000-4000-8000-00000000000c',
      'b0000000-0000-4000-8000-00000000010c',
      '  MLXXXXTRIMMED03  ',
      'b0000000-0000-4000-8000-000000000705',
      array['ORDERS_READ', 'ITEMS_READ', 'MERCHANT_PROFILE_READ']::text[],
      'b1111111-1111-4111-8111-11111111111b'
    )
  $sql$),
  'Square credential merchant id must be unpadded',
  'padded twin of an existing trimmed merchant_id is rejected by shape'
);

select is(
  (select count(*)::integer from private.square_credentials
    where btrim(merchant_id) = 'MLXXXXTRIMMED03'),
  1,
  'only the trimmed merchant_id exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into private.square_credentials (
      id, restaurant_id, pos_integration_id, merchant_id, refresh_token_secret_id,
      granted_scopes, connected_by_user_id
    ) values (
      'b0000000-0000-4000-8000-000000000606',
      'b0000000-0000-4000-8000-00000000000c',
      'b0000000-0000-4000-8000-00000000010c',
      '      ',
      'b0000000-0000-4000-8000-000000000706',
      array['ORDERS_READ', 'ITEMS_READ', 'MERCHANT_PROFILE_READ']::text[],
      'b1111111-1111-4111-8111-11111111111b'
    )
  $sql$),
  'Square credential merchant id must be unpadded',
  'direct insert rejects whitespace-only merchant_id before length CHECK'
);

select is(
  pg_temp.error_of($sql$
    update private.square_credentials
    set merchant_id = '  MLXXXXUPDATEPADDED  '
    where id = 'b0000000-0000-4000-8000-000000000604'
  $sql$),
  'Square credential merchant id must be unpadded',
  'direct update rejects padded merchant_id'
);

select is(
  pg_temp.error_of($sql$
    update private.square_credentials
    set merchant_id = 'MLXXXXUPDATETRIM01'
    where id = 'b0000000-0000-4000-8000-000000000604'
  $sql$),
  null,
  'direct update accepts trimmed merchant_id'
);

select * from finish();
rollback;
