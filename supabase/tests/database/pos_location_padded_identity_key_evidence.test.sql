create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' pos_location_padded_identity_key_evidence.test.sql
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
  ('e1111111-1111-4111-8111-11111111111f', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-pos-location-identity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('e0000000-0000-4000-8000-00000000000f', 'Padded POS Location Identity Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('e0000000-0000-4000-8000-00000000000f', 'e1111111-1111-4111-8111-11111111111f', 'manager', 'active');

insert into public.pos_integrations (id, restaurant_id, provider, status) values
  ('e0000000-0000-4000-8000-00000000010f', 'e0000000-0000-4000-8000-00000000000f', 'square', 'connected');

select has_function(
  'private',
  'enforce_pos_location_padded_identity_key_evidence',
  'padded POS location identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_locations (
      id, restaurant_id, pos_integration_id, external_location_id,
      display_name, timezone, status
    ) values (
      'e0000000-0000-4000-8000-000000000201',
      'e0000000-0000-4000-8000-00000000000f',
      'e0000000-0000-4000-8000-00000000010f',
      '  LXXXXPADDEDLOCATION01  ',
      'Padded Reject Location',
      'UTC',
      'active'
    )
  $sql$),
  'POS location external location id must be non-blank and unpadded',
  'direct insert rejects padded external_location_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_locations (
      id, restaurant_id, pos_integration_id, external_location_id,
      display_name, timezone, status
    ) values (
      'e0000000-0000-4000-8000-000000000202',
      'e0000000-0000-4000-8000-00000000000f',
      'e0000000-0000-4000-8000-00000000010f',
      E'\tLXXXXPADDEDLOCATION02\n',
      'Tab Padded Reject Location',
      'UTC',
      'active'
    )
  $sql$),
  'POS location external location id must be non-blank and unpadded',
  'direct insert rejects tab/newline-padded external_location_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_locations (
      id, restaurant_id, pos_integration_id, external_location_id,
      display_name, timezone, status
    ) values (
      'e0000000-0000-4000-8000-000000000203',
      'e0000000-0000-4000-8000-00000000000f',
      'e0000000-0000-4000-8000-00000000010f',
      'LXXXXPADDEDLOCATION03',
      'Trimmed Accept Location',
      'UTC',
      'active'
    )
  $sql$),
  null,
  'direct insert accepts trimmed identity keys'
);

select is(
  (select external_location_id from public.pos_locations
    where id = 'e0000000-0000-4000-8000-000000000203'),
  'LXXXXPADDEDLOCATION03',
  'trimmed external_location_id is stored unchanged'
);

select is(
  (select display_name from public.pos_locations
    where id = 'e0000000-0000-4000-8000-000000000203'),
  'Trimmed Accept Location',
  'trimmed identity row retains display_name'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_locations (
      id, restaurant_id, pos_integration_id, external_location_id,
      display_name, timezone, status
    ) values (
      'e0000000-0000-4000-8000-000000000204',
      'e0000000-0000-4000-8000-00000000000f',
      'e0000000-0000-4000-8000-00000000010f',
      '  LXXXXPADDEDLOCATION03  ',
      'Padded Twin Location',
      'UTC',
      'active'
    )
  $sql$),
  'POS location external location id must be non-blank and unpadded',
  'padded twin of an existing trimmed key is rejected by shape, not uniqueness'
);

select is(
  (select count(*)::integer from public.pos_locations
    where restaurant_id = 'e0000000-0000-4000-8000-00000000000f'
      and btrim(external_location_id) = 'LXXXXPADDEDLOCATION03'),
  1,
  'only the trimmed identity exists after padded twin is rejected'
);

select * from finish();
rollback;
