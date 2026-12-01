create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' mise_action_rollback_reference_padded_identity_key_evidence.test.sql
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
  ('c1111111-1111-4111-8111-11111111111a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-mise-action-rollback-ref-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('c0000000-0000-4000-8000-00000000000a', 'Padded Mise Action Rollback Ref Kitchen A', 'Cafe', 'UTC'),
  ('c0000000-0000-4000-8000-00000000000b', 'Padded Mise Action Rollback Ref Kitchen B', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('c0000000-0000-4000-8000-00000000000a', 'c1111111-1111-4111-8111-11111111111a', 'manager', 'active'),
  ('c0000000-0000-4000-8000-00000000000b', 'c1111111-1111-4111-8111-11111111111a', 'manager', 'active');

select has_function(
  'private',
  'enforce_mise_action_rollback_reference_padded_identity_key_evidence',
  'padded mise action rollback_reference identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      rollback_reference, idempotency_key
    ) values (
      'c0000000-0000-4000-8000-00000000000a',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      '  rollback-padded-1  ',
      'mise_action:rollback-padded-1'
    )
  $sql$),
  'Mise action rollback reference must be unpadded',
  'direct insert rejects padded rollback_reference'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      rollback_reference, idempotency_key
    ) values (
      'c0000000-0000-4000-8000-00000000000a',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      E'\trollback-padded-2\n',
      'mise_action:rollback-padded-2'
    )
  $sql$),
  'Mise action rollback reference must be unpadded',
  'direct insert rejects tab/newline-padded rollback_reference'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      rollback_reference, idempotency_key
    ) values (
      'c0000000-0000-4000-8000-00000000000a',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      'rollback-trimmed-3',
      'mise_action:rollback-trimmed-3'
    )
  $sql$),
  null,
  'direct insert accepts trimmed rollback_reference'
);

select is(
  (select rollback_reference from public.mise_actions
    where idempotency_key = 'mise_action:rollback-trimmed-3'),
  'rollback-trimmed-3',
  'trimmed rollback_reference is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      rollback_reference, idempotency_key
    ) values (
      'c0000000-0000-4000-8000-00000000000a',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      null,
      'mise_action:rollback-null-4'
    )
  $sql$),
  null,
  'direct insert accepts null rollback_reference'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      rollback_reference, idempotency_key
    ) values (
      'c0000000-0000-4000-8000-00000000000b',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      '  rollback-trimmed-3  ',
      'mise_action:rollback-padded-twin-5'
    )
  $sql$),
  'Mise action rollback reference must be unpadded',
  'padded twin of an existing trimmed rollback_reference is rejected by shape'
);

select is(
  (select count(*)::integer from public.mise_actions
    where btrim(coalesce(rollback_reference, '')) = 'rollback-trimmed-3'),
  1,
  'only the trimmed rollback_reference exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      rollback_reference, idempotency_key
    ) values (
      'c0000000-0000-4000-8000-00000000000b',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      '   ',
      'mise_action:rollback-whitespace-6'
    )
  $sql$),
  'Mise action rollback reference must be unpadded',
  'direct insert rejects whitespace-only rollback_reference'
);

select is(
  pg_temp.error_of($sql$
    update public.mise_actions
    set rollback_reference = '  rollback-update-padded  '
    where idempotency_key = 'mise_action:rollback-null-4'
  $sql$),
  'Mise action rollback reference must be unpadded',
  'direct update rejects padded rollback_reference'
);

select is(
  pg_temp.error_of($sql$
    update public.mise_actions
    set rollback_reference = 'rollback-update-trimmed-7'
    where idempotency_key = 'mise_action:rollback-null-4'
  $sql$),
  null,
  'direct update accepts trimmed rollback_reference'
);

select * from finish();
rollback;
