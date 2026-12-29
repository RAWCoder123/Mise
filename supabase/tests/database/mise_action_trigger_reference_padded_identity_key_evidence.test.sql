create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' mise_action_trigger_reference_padded_identity_key_evidence.test.sql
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
  ('b1111111-1111-4111-8111-11111111111a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-mise-action-trigger-ref-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('b0000000-0000-4000-8000-00000000000a', 'Padded Mise Action Trigger Ref Kitchen A', 'Cafe', 'UTC'),
  ('b0000000-0000-4000-8000-00000000000b', 'Padded Mise Action Trigger Ref Kitchen B', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('b0000000-0000-4000-8000-00000000000a', 'b1111111-1111-4111-8111-11111111111a', 'manager', 'active'),
  ('b0000000-0000-4000-8000-00000000000b', 'b1111111-1111-4111-8111-11111111111a', 'manager', 'active');

select has_function(
  'private',
  'enforce_mise_action_trigger_reference_padded_identity_key_evidence',
  'padded mise action trigger_reference identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      trigger_reference, idempotency_key
    ) values (
      'b0000000-0000-4000-8000-00000000000a',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      '  trigger-padded-1  ',
      'mise_action:trigger-padded-1'
    )
  $sql$),
  'Mise action trigger reference must be unpadded',
  'direct insert rejects padded trigger_reference'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      trigger_reference, idempotency_key
    ) values (
      'b0000000-0000-4000-8000-00000000000a',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      E'\ttrigger-padded-2\n',
      'mise_action:trigger-padded-2'
    )
  $sql$),
  'Mise action trigger reference must be unpadded',
  'direct insert rejects tab/newline-padded trigger_reference'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      trigger_reference, idempotency_key
    ) values (
      'b0000000-0000-4000-8000-00000000000a',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      'trigger-trimmed-3',
      'mise_action:trigger-trimmed-3'
    )
  $sql$),
  null,
  'direct insert accepts trimmed trigger_reference'
);

select is(
  (select trigger_reference from public.mise_actions
    where idempotency_key = 'mise_action:trigger-trimmed-3'),
  'trigger-trimmed-3',
  'trimmed trigger_reference is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      trigger_reference, idempotency_key
    ) values (
      'b0000000-0000-4000-8000-00000000000a',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      null,
      'mise_action:trigger-null-4'
    )
  $sql$),
  null,
  'direct insert accepts null trigger_reference'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      trigger_reference, idempotency_key
    ) values (
      'b0000000-0000-4000-8000-00000000000b',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      '  trigger-trimmed-3  ',
      'mise_action:trigger-padded-twin-5'
    )
  $sql$),
  'Mise action trigger reference must be unpadded',
  'padded twin of an existing trimmed trigger_reference is rejected by shape'
);

select is(
  (select count(*)::integer from public.mise_actions
    where btrim(coalesce(trigger_reference, '')) = 'trigger-trimmed-3'),
  1,
  'only the trimmed trigger_reference exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      trigger_reference, idempotency_key
    ) values (
      'b0000000-0000-4000-8000-00000000000b',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      '   ',
      'mise_action:trigger-whitespace-6'
    )
  $sql$),
  'Mise action trigger reference must be unpadded',
  'direct insert rejects whitespace-only trigger_reference'
);

select is(
  pg_temp.error_of($sql$
    update public.mise_actions
    set trigger_reference = '  trigger-update-padded  '
    where idempotency_key = 'mise_action:trigger-null-4'
  $sql$),
  'Mise action trigger reference must be unpadded',
  'direct update rejects padded trigger_reference'
);

select is(
  pg_temp.error_of($sql$
    update public.mise_actions
    set trigger_reference = 'trigger-update-trimmed-7'
    where idempotency_key = 'mise_action:trigger-null-4'
  $sql$),
  null,
  'direct update accepts trimmed trigger_reference'
);

select * from finish();
rollback;
