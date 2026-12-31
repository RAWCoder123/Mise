create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' mise_action_error_code_padded_identity_key_evidence.test.sql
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
  ('d1111111-1111-4111-8111-11111111111d', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-mise-action-error-code-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('d0000000-0000-4000-8000-00000000000a', 'Padded Mise Action Error Code Kitchen A', 'Cafe', 'UTC'),
  ('d0000000-0000-4000-8000-00000000000b', 'Padded Mise Action Error Code Kitchen B', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('d0000000-0000-4000-8000-00000000000a', 'd1111111-1111-4111-8111-11111111111d', 'manager', 'active'),
  ('d0000000-0000-4000-8000-00000000000b', 'd1111111-1111-4111-8111-11111111111d', 'manager', 'active');

select has_function(
  'private',
  'enforce_mise_action_error_code_padded_identity_key_evidence',
  'padded mise action error_code identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      error_code, idempotency_key
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      '  supplier_email_outcome_unknown  ',
      'mise_action:error-code-padded-1'
    )
  $sql$),
  'Mise action error code must be unpadded',
  'direct insert rejects padded error_code'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      error_code, idempotency_key
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      E'\tsupplier_email_outcome_unknown\n',
      'mise_action:error-code-padded-2'
    )
  $sql$),
  'Mise action error code must be unpadded',
  'direct insert rejects tab/newline-padded error_code'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      error_code, idempotency_key
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      'supplier_email_outcome_unknown',
      'mise_action:error-code-trimmed-3'
    )
  $sql$),
  null,
  'direct insert accepts trimmed error_code'
);

select is(
  (select error_code from public.mise_actions
    where idempotency_key = 'mise_action:error-code-trimmed-3'),
  'supplier_email_outcome_unknown',
  'trimmed error_code is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      error_code, idempotency_key
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      null,
      'mise_action:error-code-null-4'
    )
  $sql$),
  null,
  'direct insert accepts null error_code'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      error_code, idempotency_key
    ) values (
      'd0000000-0000-4000-8000-00000000000b',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      '  supplier_email_outcome_unknown  ',
      'mise_action:error-code-padded-twin-5'
    )
  $sql$),
  'Mise action error code must be unpadded',
  'padded twin of an existing trimmed error_code is rejected by shape'
);

select is(
  (select count(*)::integer from public.mise_actions
    where btrim(coalesce(error_code, '')) = 'supplier_email_outcome_unknown'),
  1,
  'only the trimmed error_code exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.mise_actions (
      restaurant_id, action_type, execution_mode, status, autonomy_level,
      error_code, idempotency_key
    ) values (
      'd0000000-0000-4000-8000-00000000000b',
      'create_internal_task',
      'observe',
      'prepared',
      1,
      '   ',
      'mise_action:error-code-whitespace-6'
    )
  $sql$),
  'Mise action error code must be unpadded',
  'direct insert rejects whitespace-only error_code'
);

select is(
  pg_temp.error_of($sql$
    update public.mise_actions
    set error_code = '  supplier_email_outcome_unknown  '
    where idempotency_key = 'mise_action:error-code-null-4'
  $sql$),
  'Mise action error code must be unpadded',
  'direct update rejects padded error_code'
);

select is(
  pg_temp.error_of($sql$
    update public.mise_actions
    set error_code = 'gmail_send_failed'
    where idempotency_key = 'mise_action:error-code-null-4'
  $sql$),
  null,
  'direct update accepts trimmed error_code'
);

select * from finish();
rollback;
