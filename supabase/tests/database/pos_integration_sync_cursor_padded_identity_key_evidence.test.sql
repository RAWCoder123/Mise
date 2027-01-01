create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' pos_integration_sync_cursor_padded_identity_key_evidence.test.sql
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
   'authenticated', 'authenticated', 'padded-pos-sync-cursor-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('f0000000-0000-4000-8000-00000000000a', 'Padded POS Sync Cursor Kitchen A', 'Cafe', 'UTC'),
  ('f0000000-0000-4000-8000-00000000000b', 'Padded POS Sync Cursor Kitchen B', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('f0000000-0000-4000-8000-00000000000a', 'f1111111-1111-4111-8111-11111111111a', 'manager', 'active'),
  ('f0000000-0000-4000-8000-00000000000b', 'f1111111-1111-4111-8111-11111111111a', 'manager', 'active');

select has_function(
  'private',
  'enforce_pos_integration_sync_cursor_padded_identity_key_evidence',
  'padded POS integration sync_cursor identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_integrations (
      id, restaurant_id, provider, status, sync_cursor
    ) values (
      'f0000000-0000-4000-8000-000000000201',
      'f0000000-0000-4000-8000-00000000000a',
      'square',
      'connected',
      '  cursor-padded-1  '
    )
  $sql$),
  'POS integration sync cursor must be unpadded',
  'direct insert rejects padded sync_cursor'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_integrations (
      id, restaurant_id, provider, status, sync_cursor
    ) values (
      'f0000000-0000-4000-8000-000000000202',
      'f0000000-0000-4000-8000-00000000000a',
      'toast',
      'connected',
      E'\tcursor-padded-2\n'
    )
  $sql$),
  'POS integration sync cursor must be unpadded',
  'direct insert rejects tab/newline-padded sync_cursor'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_integrations (
      id, restaurant_id, provider, status, sync_cursor
    ) values (
      'f0000000-0000-4000-8000-000000000203',
      'f0000000-0000-4000-8000-00000000000a',
      'clover',
      'connected',
      'cursor-trimmed-3'
    )
  $sql$),
  null,
  'direct insert accepts trimmed sync_cursor'
);

select is(
  (select sync_cursor from public.pos_integrations
    where id = 'f0000000-0000-4000-8000-000000000203'),
  'cursor-trimmed-3',
  'trimmed sync_cursor is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_integrations (
      id, restaurant_id, provider, status, sync_cursor
    ) values (
      'f0000000-0000-4000-8000-000000000204',
      'f0000000-0000-4000-8000-00000000000a',
      'lightspeed',
      'not_connected',
      null
    )
  $sql$),
  null,
  'direct insert accepts null sync_cursor on not_connected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_integrations (
      id, restaurant_id, provider, status, sync_cursor
    ) values (
      'f0000000-0000-4000-8000-000000000205',
      'f0000000-0000-4000-8000-00000000000b',
      'square',
      'connected',
      '  cursor-trimmed-3  '
    )
  $sql$),
  'POS integration sync cursor must be unpadded',
  'padded twin of an existing trimmed sync_cursor is rejected by shape'
);

select is(
  (select count(*)::integer from public.pos_integrations
    where btrim(coalesce(sync_cursor, '')) = 'cursor-trimmed-3'),
  1,
  'only the trimmed sync_cursor exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_integrations (
      id, restaurant_id, provider, status, sync_cursor
    ) values (
      'f0000000-0000-4000-8000-000000000206',
      'f0000000-0000-4000-8000-00000000000b',
      'toast',
      'connected',
      '   '
    )
  $sql$),
  'POS integration sync cursor must be unpadded',
  'direct insert rejects whitespace-only sync_cursor'
);

select is(
  pg_temp.error_of($sql$
    update public.pos_integrations
    set sync_cursor = '  cursor-update-padded  '
    where id = 'f0000000-0000-4000-8000-000000000204'
  $sql$),
  'POS integration sync cursor must be unpadded',
  'direct update rejects padded sync_cursor'
);

select is(
  pg_temp.error_of($sql$
    update public.pos_integrations
    set status = 'connected',
        sync_cursor = 'cursor-update-trimmed-4'
    where id = 'f0000000-0000-4000-8000-000000000204'
  $sql$),
  null,
  'direct update accepts trimmed sync_cursor'
);

select * from finish();
rollback;
