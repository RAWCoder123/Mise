create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' activity_event_trigger_reference_padded_identity_key_evidence.test.sql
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
   'authenticated', 'authenticated', 'padded-activity-trigger-ref-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('b0000000-0000-4000-8000-00000000000a', 'Padded Activity Trigger Ref Kitchen A', 'Cafe', 'UTC'),
  ('b0000000-0000-4000-8000-00000000000b', 'Padded Activity Trigger Ref Kitchen B', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('b0000000-0000-4000-8000-00000000000a', 'b1111111-1111-4111-8111-11111111111a', 'manager', 'active'),
  ('b0000000-0000-4000-8000-00000000000b', 'b1111111-1111-4111-8111-11111111111a', 'manager', 'active');

select has_function(
  'private',
  'enforce_activity_event_trigger_reference_padded_identity_key_evidence',
  'padded activity event trigger_reference identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, trigger_reference, autonomy_level,
      status, idempotency_key
    ) values (
      'b0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Padded trigger reference fixture',
      'Direct insert with space-padded trigger_reference.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      '  trigger:padded-1  ',
      2,
      'monitoring',
      'activity:trigger-padded-1'
    )
  $sql$),
  'Activity event trigger reference must be unpadded',
  'direct insert rejects padded trigger_reference'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, trigger_reference, autonomy_level,
      status, idempotency_key
    ) values (
      'b0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Tab-padded trigger reference fixture',
      'Direct insert with tab/newline-padded trigger_reference.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      E'\ttrigger:padded-2\n',
      2,
      'monitoring',
      'activity:trigger-padded-2'
    )
  $sql$),
  'Activity event trigger reference must be unpadded',
  'direct insert rejects tab/newline-padded trigger_reference'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, trigger_reference, autonomy_level,
      status, idempotency_key
    ) values (
      'b0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Trimmed trigger reference fixture',
      'Direct insert with already-trimmed trigger_reference.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      'trigger:trimmed-3',
      2,
      'monitoring',
      'activity:trigger-trimmed-3'
    )
  $sql$),
  null,
  'direct insert accepts trimmed trigger_reference'
);

select is(
  (select trigger_reference from public.activity_events
    where idempotency_key = 'activity:trigger-trimmed-3'),
  'trigger:trimmed-3',
  'trimmed trigger_reference is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, trigger_reference, autonomy_level,
      status, idempotency_key
    ) values (
      'b0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Null trigger reference fixture',
      'Direct insert with null trigger_reference.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      null,
      2,
      'monitoring',
      'activity:trigger-null-4'
    )
  $sql$),
  null,
  'direct insert accepts null trigger_reference'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, trigger_reference, autonomy_level,
      status, idempotency_key
    ) values (
      'b0000000-0000-4000-8000-00000000000b',
      'inventory_risk_detected',
      'inventory',
      'Padded twin trigger reference fixture',
      'Padded twin of an existing trimmed trigger_reference.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      '  trigger:trimmed-3  ',
      2,
      'monitoring',
      'activity:trigger-padded-twin-5'
    )
  $sql$),
  'Activity event trigger reference must be unpadded',
  'padded twin of an existing trimmed trigger_reference is rejected by shape'
);

select is(
  (select count(*)::integer from public.activity_events
    where btrim(coalesce(trigger_reference, '')) = 'trigger:trimmed-3'),
  1,
  'only the trimmed trigger_reference exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, trigger_reference, autonomy_level,
      status, idempotency_key
    ) values (
      'b0000000-0000-4000-8000-00000000000b',
      'inventory_risk_detected',
      'inventory',
      'Whitespace-only trigger reference fixture',
      'Direct insert with whitespace-only trigger_reference.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      '   ',
      2,
      'monitoring',
      'activity:trigger-whitespace-6'
    )
  $sql$),
  'Activity event trigger reference must be unpadded',
  'direct insert rejects whitespace-only trigger_reference'
);

set local role service_role;

select is(
  pg_temp.error_of($sql$
    select public.service_append_activity_event(
      'b0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'RPC padded trim fixture',
      'Service append with padded trigger_reference still trims.',
      now(),
      'mise',
      'mise',
      null,
      'inventory_risk',
      '  trigger:rpc-padded-7  ',
      '[]'::jsonb,
      array['mise']::text[],
      null,
      null,
      2::smallint,
      0.8::numeric,
      'monitoring',
      false,
      null,
      'inventory_item',
      'item:trigger-rpc',
      null,
      null,
      null,
      'activity:trigger-rpc-7',
      '{}'::jsonb,
      null,
      null,
      null
    )
  $sql$),
  null,
  'RPC padded trigger_reference still trims and records'
);

select is(
  (select trigger_reference from public.activity_events
    where idempotency_key = 'activity:trigger-rpc-7'),
  'trigger:rpc-padded-7',
  'RPC padded trigger_reference stores the trimmed identity'
);

reset role;

select * from finish();
rollback;
