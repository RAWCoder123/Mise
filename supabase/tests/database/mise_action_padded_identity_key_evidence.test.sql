create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' mise_action_padded_identity_key_evidence.test.sql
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
  ('a1111111-1111-4111-8111-11111111111a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-mise-action-identity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('a0000000-0000-4000-8000-00000000000a', 'Padded Mise Action Identity Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('a0000000-0000-4000-8000-00000000000a', 'a1111111-1111-4111-8111-11111111111a', 'manager', 'active');

select has_function(
  'private',
  'enforce_mise_action_padded_identity_key_evidence',
  'padded mise action identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      idempotency_key
    ) values (
      'a0000000-0000-4000-8000-00000000000a',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      '  mise_action:padded-space-1  '
    )
  $sql$),
  'Mise action idempotency key must be non-blank and unpadded',
  'direct insert rejects padded idempotency_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      idempotency_key
    ) values (
      'a0000000-0000-4000-8000-00000000000a',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      E'\tmise_action:padded-tab-1\n'
    )
  $sql$),
  'Mise action idempotency key must be non-blank and unpadded',
  'direct insert rejects tab/newline-padded idempotency_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      reason, idempotency_key
    ) values (
      'a0000000-0000-4000-8000-00000000000a',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      'Trimmed identity fixture',
      'mise_action:padded-ok-1'
    )
  $sql$),
  null,
  'direct insert accepts trimmed identity keys'
);

select is(
  (select idempotency_key from public.mise_actions
    where idempotency_key = 'mise_action:padded-ok-1'),
  'mise_action:padded-ok-1',
  'trimmed idempotency_key is stored unchanged'
);

select is(
  (select reason from public.mise_actions
    where idempotency_key = 'mise_action:padded-ok-1'),
  'Trimmed identity fixture',
  'trimmed identity row retains operator-facing reason'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      idempotency_key
    ) values (
      'a0000000-0000-4000-8000-00000000000a',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      '  mise_action:padded-ok-1  '
    )
  $sql$),
  'Mise action idempotency key must be non-blank and unpadded',
  'padded twin of an existing trimmed key is rejected by shape, not uniqueness'
);

select is(
  (select count(*)::integer from public.mise_actions
    where restaurant_id = 'a0000000-0000-4000-8000-00000000000a'
      and btrim(idempotency_key) = 'mise_action:padded-ok-1'),
  1,
  'only the trimmed identity exists after padded twin is rejected'
);

select * from finish();
rollback;
