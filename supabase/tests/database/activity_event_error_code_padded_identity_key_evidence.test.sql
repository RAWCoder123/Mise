-- Fail-closed padded activity_events.error_code identity key evidence.
-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' activity_event_error_code_padded_identity_key_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.

begin;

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
  ('e1111111-1111-4111-8111-11111111111e', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-activity-error-code-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('e0000000-0000-4000-8000-00000000000a', 'Padded Activity Error Code Kitchen A', 'Cafe', 'UTC'),
  ('e0000000-0000-4000-8000-00000000000b', 'Padded Activity Error Code Kitchen B', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('e0000000-0000-4000-8000-00000000000a', 'e1111111-1111-4111-8111-11111111111e', 'manager', 'active'),
  ('e0000000-0000-4000-8000-00000000000b', 'e1111111-1111-4111-8111-11111111111e', 'manager', 'active');

select has_function(
  'private',
  'enforce_activity_event_error_code_padded_identity_key_evidence',
  'padded activity event error_code identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      error_code, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'automation_failed',
      'system',
      'Padded error code fixture',
      'Direct insert with space-padded error_code.',
      now(),
      'mise',
      'mise',
      'automation_failure',
      2,
      'failed',
      '  supplier_email_outcome_unknown  ',
      'activity:error-code-padded-1'
    )
  $sql$),
  'Activity event error code must be unpadded',
  'direct insert rejects padded error_code'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      error_code, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'automation_failed',
      'system',
      'Tab-padded error code fixture',
      'Direct insert with tab/newline-padded error_code.',
      now(),
      'mise',
      'mise',
      'automation_failure',
      2,
      'failed',
      E'\tsupplier_email_outcome_unknown\n',
      'activity:error-code-padded-2'
    )
  $sql$),
  'Activity event error code must be unpadded',
  'direct insert rejects tab/newline-padded error_code'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      error_code, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'automation_failed',
      'system',
      'Trimmed error code fixture',
      'Direct insert with already-trimmed error_code.',
      now(),
      'mise',
      'mise',
      'automation_failure',
      2,
      'failed',
      'supplier_email_outcome_unknown',
      'activity:error-code-trimmed-3'
    )
  $sql$),
  null,
  'direct insert accepts trimmed error_code'
);

select is(
  (select error_code from public.activity_events
    where idempotency_key = 'activity:error-code-trimmed-3'),
  'supplier_email_outcome_unknown',
  'trimmed error_code is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      error_code, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'automation_failed',
      'system',
      'Null error code fixture',
      'Direct insert with null error_code.',
      now(),
      'mise',
      'mise',
      'automation_failure',
      2,
      'failed',
      null,
      'activity:error-code-null-4'
    )
  $sql$),
  null,
  'direct insert accepts null error_code'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      error_code, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000b',
      'automation_failed',
      'system',
      'Padded twin error code fixture',
      'Padded twin of an existing trimmed error_code.',
      now(),
      'mise',
      'mise',
      'automation_failure',
      2,
      'failed',
      '  supplier_email_outcome_unknown  ',
      'activity:error-code-padded-twin-5'
    )
  $sql$),
  'Activity event error code must be unpadded',
  'padded twin of an existing trimmed error_code is rejected by shape'
);

select is(
  (select count(*)::integer from public.activity_events
    where btrim(coalesce(error_code, '')) = 'supplier_email_outcome_unknown'),
  1,
  'only the trimmed error_code exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      error_code, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000b',
      'automation_failed',
      'system',
      'Whitespace-only error code fixture',
      'Direct insert with whitespace-only error_code.',
      now(),
      'mise',
      'mise',
      'automation_failure',
      2,
      'failed',
      '   ',
      'activity:error-code-whitespace-6'
    )
  $sql$),
  'Activity event error code must be unpadded',
  'direct insert rejects whitespace-only error_code'
);

set local role service_role;

select is(
  pg_temp.error_of($sql$
    select public.service_append_activity_event(
      'e0000000-0000-4000-8000-00000000000a',
      'automation_failed',
      'system',
      'RPC padded trim fixture',
      'Service append with padded error_code still trims.',
      now(),
      'mise',
      'mise',
      null,
      'automation_failure',
      null,
      '[]'::jsonb,
      array['mise']::text[],
      null,
      null,
      2::smallint,
      0.8::numeric,
      'failed',
      false,
      null,
      null,
      null,
      null,
      null,
      null,
      'activity:error-code-rpc-7',
      '{}'::jsonb,
      '  supplier_email_outcome_unknown  ',
      null,
      null
    )
  $sql$),
  null,
  'RPC padded error_code still trims and records'
);

select is(
  (select error_code from public.activity_events
    where idempotency_key = 'activity:error-code-rpc-7'),
  'supplier_email_outcome_unknown',
  'RPC padded error_code stores the trimmed identity'
);

reset role;

select * from finish();
rollback;
