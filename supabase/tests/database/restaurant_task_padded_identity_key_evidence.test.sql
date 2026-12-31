create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' restaurant_task_padded_identity_key_evidence.test.sql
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
  ('d1111111-1111-4111-8111-11111111111a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-task-identity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('d0000000-0000-4000-8000-00000000000a', 'Padded Task Identity Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('d0000000-0000-4000-8000-00000000000a', 'd1111111-1111-4111-8111-11111111111a', 'manager', 'active');

select has_function(
  'private',
  'enforce_restaurant_task_padded_identity_key_evidence',
  'padded restaurant task identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_tasks (
      restaurant_id, title, created_by, client_task_id, source_reference
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'Count onions',
      'd1111111-1111-4111-8111-11111111111a',
      '  client-padded-task-1  ',
      null
    )
  $sql$),
  'Restaurant task client task id must be non-blank and unpadded',
  'direct insert rejects padded client_task_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_tasks (
      restaurant_id, title, created_by, client_task_id, source_reference
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'Count onions',
      'd1111111-1111-4111-8111-11111111111a',
      'client-padded-source-1',
      '  inventory-risk:onions  '
    )
  $sql$),
  'Restaurant task source reference must be non-blank and unpadded',
  'direct insert rejects padded source_reference'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_tasks (
      restaurant_id, title, created_by, client_task_id, source_reference
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'Count onions',
      'd1111111-1111-4111-8111-11111111111a',
      E'\tclient-padded-tab-1\n',
      null
    )
  $sql$),
  'Restaurant task client task id must be non-blank and unpadded',
  'direct insert rejects tab/newline-padded client_task_id'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'd1111111-1111-4111-8111-11111111111a', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is(
  pg_temp.error_of($sql$
    select public.create_restaurant_task(
      'd0000000-0000-4000-8000-00000000000a',
      '  client-padded-rpc-1  ',
      'Confirm onion count',
      'Count the walk-in case.',
      'human', 'inventory', 'urgent', 'now', null, null, null, null,
      'member', null, 'none', '[]'::jsonb,
      null, null, null, null, '  inventory-risk:onions  ', array[]::uuid[]
    )
  $sql$),
  null,
  'RPC padded identity keys still trim and create'
);

select is(
  (select client_task_id from public.restaurant_tasks
    where client_task_id = 'client-padded-rpc-1'),
  'client-padded-rpc-1',
  'RPC padded client_task_id stores the trimmed identity'
);

select is(
  (select source_reference from public.restaurant_tasks
    where client_task_id = 'client-padded-rpc-1'),
  'inventory-risk:onions',
  'RPC padded source_reference stores the trimmed identity'
);

reset role;

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_tasks (
      restaurant_id, title, created_by, client_task_id, source_reference
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'Count onions',
      'd1111111-1111-4111-8111-11111111111a',
      'client-padded-ok-1',
      'inventory-risk:onions-ok'
    )
  $sql$),
  null,
  'direct insert accepts trimmed identity keys'
);

select is(
  (select client_task_id from public.restaurant_tasks
    where client_task_id = 'client-padded-ok-1'),
  'client-padded-ok-1',
  'trimmed client_task_id is stored unchanged'
);

select is(
  (select source_reference from public.restaurant_tasks
    where client_task_id = 'client-padded-ok-1'),
  'inventory-risk:onions-ok',
  'trimmed source_reference is stored unchanged'
);

select * from finish();
rollback;
