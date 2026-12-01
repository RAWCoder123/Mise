create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' pos_integration_external_location_id_padded_identity_key_evidence.test.sql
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
  ('f1111111-1111-4111-8111-11111111111a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-pos-ext-loc-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('f0000000-0000-4000-8000-00000000000a', 'Padded POS Ext Loc Kitchen A', 'Cafe', 'UTC'),
  ('f0000000-0000-4000-8000-00000000000b', 'Padded POS Ext Loc Kitchen B', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('f0000000-0000-4000-8000-00000000000a', 'f1111111-1111-4111-8111-11111111111a', 'manager', 'active'),
  ('f0000000-0000-4000-8000-00000000000b', 'f1111111-1111-4111-8111-11111111111a', 'manager', 'active');

select has_function(
  'private',
  'enforce_pos_integration_external_location_id_padded_identity_key_evidence',
  'padded POS integration external_location_id identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_integrations (
      id, restaurant_id, provider, status, external_location_id
    ) values (
      'f0000000-0000-4000-8000-000000000201',
      'f0000000-0000-4000-8000-00000000000a',
      'square',
      'connected',
      '  loc-padded-1  '
    )
  $sql$),
  'POS integration external location id must be unpadded',
  'direct insert rejects padded external_location_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_integrations (
      id, restaurant_id, provider, status, external_location_id
    ) values (
      'f0000000-0000-4000-8000-000000000202',
      'f0000000-0000-4000-8000-00000000000a',
      'toast',
      'connected',
      E'\tloc-padded-2\n'
    )
  $sql$),
  'POS integration external location id must be unpadded',
  'direct insert rejects tab/newline-padded external_location_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_integrations (
      id, restaurant_id, provider, status, external_location_id
    ) values (
      'f0000000-0000-4000-8000-000000000203',
      'f0000000-0000-4000-8000-00000000000a',
      'clover',
      'connected',
      'loc-trimmed-3'
    )
  $sql$),
  null,
  'direct insert accepts trimmed external_location_id'
);

select is(
  (select external_location_id from public.pos_integrations
    where id = 'f0000000-0000-4000-8000-000000000203'),
  'loc-trimmed-3',
  'trimmed external_location_id is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_integrations (
      id, restaurant_id, provider, status, external_location_id
    ) values (
      'f0000000-0000-4000-8000-000000000204',
      'f0000000-0000-4000-8000-00000000000a',
      'lightspeed',
      'not_connected',
      null
    )
  $sql$),
  null,
  'direct insert accepts null external_location_id on not_connected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_integrations (
      id, restaurant_id, provider, status, external_location_id
    ) values (
      'f0000000-0000-4000-8000-000000000205',
      'f0000000-0000-4000-8000-00000000000b',
      'square',
      'connected',
      '  loc-trimmed-3  '
    )
  $sql$),
  'POS integration external location id must be unpadded',
  'padded twin of an existing trimmed external_location_id is rejected by shape'
);

select is(
  (select count(*)::integer from public.pos_integrations
    where btrim(coalesce(external_location_id, '')) = 'loc-trimmed-3'),
  1,
  'only the trimmed external_location_id exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_integrations (
      id, restaurant_id, provider, status, external_location_id
    ) values (
      'f0000000-0000-4000-8000-000000000206',
      'f0000000-0000-4000-8000-00000000000b',
      'toast',
      'connected',
      '   '
    )
  $sql$),
  'POS integration external location id must be unpadded',
  'direct insert rejects whitespace-only external_location_id'
);

select is(
  pg_temp.error_of($sql$
    update public.pos_integrations
    set external_location_id = '  loc-update-padded  '
    where id = 'f0000000-0000-4000-8000-000000000204'
  $sql$),
  'POS integration external location id must be unpadded',
  'direct update rejects padded external_location_id'
);

select is(
  pg_temp.error_of($sql$
    update public.pos_integrations
    set status = 'connected',
        external_location_id = 'loc-update-trimmed-4'
    where id = 'f0000000-0000-4000-8000-000000000204'
  $sql$),
  null,
  'direct update accepts trimmed external_location_id'
);

select * from finish();
rollback;
