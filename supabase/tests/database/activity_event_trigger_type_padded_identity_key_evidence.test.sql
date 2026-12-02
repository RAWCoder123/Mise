create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' activity_event_trigger_type_padded_identity_key_evidence.test.sql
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
  ('e2111111-1111-4111-8111-11111111111e', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-activity-trigger-type-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('e2000000-0000-4000-8000-00000000000e', 'Padded Activity Trigger Type Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('e2000000-0000-4000-8000-00000000000e', 'e2111111-1111-4111-8111-11111111111e', 'manager', 'active');

select has_function(
  'private',
  'enforce_activity_event_trigger_type_padded_identity_key_evidence',
  'padded activity event trigger_type identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status, idempotency_key
    ) values (
      'e2000000-0000-4000-8000-00000000000e',
      'inventory_risk_detected',
      'inventory',
      'Padded trigger type fixture',
      'Direct insert with space-padded trigger_type.',
      now(),
      'mise',
      'mise',
      '  inventory_risk  ',
      2,
      'monitoring',
      'activity:trigger-type-padded-1'
    )
  $sql$),
  'Activity event trigger type must be unpadded',
  'direct insert rejects padded trigger_type'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status, idempotency_key
    ) values (
      'e2000000-0000-4000-8000-00000000000e',
      'inventory_risk_detected',
      'inventory',
      'Tab-padded trigger type fixture',
      'Direct insert with tab/newline-padded trigger_type.',
      now(),
      'mise',
      'mise',
      E'\tinventory_risk\n',
      2,
      'monitoring',
      'activity:trigger-type-padded-tab-1'
    )
  $sql$),
  'Activity event trigger type must be unpadded',
  'direct insert rejects tab/newline-padded trigger_type'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status, idempotency_key
    ) values (
      'e2000000-0000-4000-8000-00000000000e',
      'inventory_risk_detected',
      'inventory',
      'Trimmed trigger type fixture',
      'Direct insert with already-trimmed trigger_type.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      'activity:trigger-type-trimmed-1'
    )
  $sql$),
  null,
  'direct insert accepts trimmed trigger_type'
);

select is(
  (select trigger_type from public.activity_events
    where idempotency_key = 'activity:trigger-type-trimmed-1'),
  'inventory_risk',
  'trimmed trigger_type is stored unchanged'
);

set local role service_role;

select is(
  pg_temp.error_of($sql$
    select public.service_append_activity_event(
      'e2000000-0000-4000-8000-00000000000e',
      'inventory_risk_detected',
      'inventory',
      'RPC padded trim fixture',
      'Service append with padded trigger_type still trims.',
      now(),
      'mise',
      'mise',
      null,
      '  inventory_risk_rpc  ',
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
      'inventory_item',
      'item:trigger-type-rpc',
      null,
      null,
      null,
      'activity:trigger-type-rpc-1',
      '{}'::jsonb,
      null,
      null,
      null
    )
  $sql$),
  null,
  'RPC padded trigger_type still trims and records'
);

select is(
  (select trigger_type from public.activity_events
    where idempotency_key = 'activity:trigger-type-rpc-1'),
  'inventory_risk_rpc',
  'RPC padded trigger_type stores the trimmed identity'
);

reset role;

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status, idempotency_key
    ) values (
      'e2000000-0000-4000-8000-00000000000e',
      'inventory_risk_detected',
      'inventory',
      'Padded twin trigger type fixture',
      'Padded twin of an existing trimmed trigger_type.',
      now(),
      'mise',
      'mise',
      '  inventory_risk  ',
      2,
      'monitoring',
      'activity:trigger-type-padded-twin-1'
    )
  $sql$),
  'Activity event trigger type must be unpadded',
  'padded twin of an existing trimmed trigger_type is rejected by shape'
);

select is(
  (select count(*)::integer from public.activity_events
    where btrim(trigger_type) = 'inventory_risk'),
  1,
  'only the trimmed trigger_type exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status, idempotency_key
    ) values (
      'e2000000-0000-4000-8000-00000000000e',
      'inventory_risk_detected',
      'inventory',
      'Second trimmed trigger type fixture',
      'Direct insert with a second already-trimmed trigger_type.',
      now(),
      'mise',
      'mise',
      'delivery_risk',
      2,
      'monitoring',
      'activity:trigger-type-trimmed-2'
    )
  $sql$),
  null,
  'direct insert accepts a second trimmed trigger_type'
);

select is(
  (select trigger_type from public.activity_events
    where idempotency_key = 'activity:trigger-type-trimmed-2'),
  'delivery_risk',
  'second trimmed trigger_type is stored unchanged'
);

select * from finish();
rollback;
