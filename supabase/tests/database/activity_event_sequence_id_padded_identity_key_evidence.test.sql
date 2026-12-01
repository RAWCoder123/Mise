create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' activity_event_sequence_id_padded_identity_key_evidence.test.sql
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
   'authenticated', 'authenticated', 'padded-activity-sequence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('d0000000-0000-4000-8000-00000000000a', 'Padded Activity Sequence Kitchen A', 'Cafe', 'UTC'),
  ('d0000000-0000-4000-8000-00000000000b', 'Padded Activity Sequence Kitchen B', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('d0000000-0000-4000-8000-00000000000a', 'd1111111-1111-4111-8111-11111111111d', 'manager', 'active'),
  ('d0000000-0000-4000-8000-00000000000b', 'd1111111-1111-4111-8111-11111111111d', 'manager', 'active');

select has_function(
  'private',
  'enforce_activity_event_sequence_id_padded_identity_key_evidence',
  'padded activity event sequence_id identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      sequence_id, idempotency_key
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Padded sequence id fixture',
      'Direct insert with space-padded sequence_id.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      '  sequence:padded-1  ',
      'activity:sequence-padded-1'
    )
  $sql$),
  'Activity event sequence id must be unpadded',
  'direct insert rejects padded sequence_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      sequence_id, idempotency_key
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Tab-padded sequence id fixture',
      'Direct insert with tab/newline-padded sequence_id.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      E'\tsequence:padded-2\n',
      'activity:sequence-padded-2'
    )
  $sql$),
  'Activity event sequence id must be unpadded',
  'direct insert rejects tab/newline-padded sequence_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      sequence_id, idempotency_key
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Trimmed sequence id fixture',
      'Direct insert with already-trimmed sequence_id.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      'sequence:trimmed-3',
      'activity:sequence-trimmed-3'
    )
  $sql$),
  null,
  'direct insert accepts trimmed sequence_id'
);

select is(
  (select sequence_id from public.activity_events
    where idempotency_key = 'activity:sequence-trimmed-3'),
  'sequence:trimmed-3',
  'trimmed sequence_id is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      sequence_id, idempotency_key
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Null sequence id fixture',
      'Direct insert with null sequence_id.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      null,
      'activity:sequence-null-4'
    )
  $sql$),
  null,
  'direct insert accepts null sequence_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      sequence_id, idempotency_key
    ) values (
      'd0000000-0000-4000-8000-00000000000b',
      'inventory_risk_detected',
      'inventory',
      'Padded twin sequence id fixture',
      'Padded twin of an existing trimmed sequence_id.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      '  sequence:trimmed-3  ',
      'activity:sequence-padded-twin-5'
    )
  $sql$),
  'Activity event sequence id must be unpadded',
  'padded twin of an existing trimmed sequence_id is rejected by shape'
);

select is(
  (select count(*)::integer from public.activity_events
    where btrim(coalesce(sequence_id, '')) = 'sequence:trimmed-3'),
  1,
  'only the trimmed sequence_id exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      sequence_id, idempotency_key
    ) values (
      'd0000000-0000-4000-8000-00000000000b',
      'inventory_risk_detected',
      'inventory',
      'Whitespace-only sequence id fixture',
      'Direct insert with whitespace-only sequence_id.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      '   ',
      'activity:sequence-whitespace-6'
    )
  $sql$),
  'Activity event sequence id must be unpadded',
  'direct insert rejects whitespace-only sequence_id'
);

set local role service_role;

select is(
  pg_temp.error_of($sql$
    select public.service_append_activity_event(
      'd0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'RPC padded trim fixture',
      'Service append with padded sequence_id still trims.',
      now(),
      'mise',
      'mise',
      null,
      'inventory_risk',
      null,
      '[]'::jsonb,
      array['mise']::text[],
      null,
      null,
      2::smallint,
      0.8::numeric,
      'monitoring',
      false,
      null,
      null,
      null,
      '  sequence:rpc-padded-7  ',
      null,
      null,
      'activity:sequence-rpc-7',
      '{}'::jsonb,
      null,
      null,
      null
    )
  $sql$),
  null,
  'RPC padded sequence_id still trims and records'
);

select is(
  (select sequence_id from public.activity_events
    where idempotency_key = 'activity:sequence-rpc-7'),
  'sequence:rpc-padded-7',
  'RPC padded sequence_id stores the trimmed identity'
);

reset role;

select * from finish();
rollback;
