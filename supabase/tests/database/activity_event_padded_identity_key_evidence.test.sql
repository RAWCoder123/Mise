create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' activity_event_padded_identity_key_evidence.test.sql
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
   'authenticated', 'authenticated', 'padded-activity-identity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('a0000000-0000-4000-8000-00000000000a', 'Padded Activity Identity Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('a0000000-0000-4000-8000-00000000000a', 'a1111111-1111-4111-8111-11111111111a', 'manager', 'active');

select has_function(
  'private',
  'enforce_activity_event_padded_identity_key_evidence',
  'padded activity event identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status, idempotency_key
    ) values (
      'a0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Padded identity fixture',
      'Direct insert with space-padded idempotency key.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      '  activity:padded-space-1  '
    )
  $sql$),
  'Activity event idempotency key must be non-blank and unpadded',
  'direct insert rejects padded idempotency_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status, idempotency_key
    ) values (
      'a0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Tab-padded identity fixture',
      'Direct insert with tab/newline-padded idempotency key.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      E'\tactivity:padded-tab-1\n'
    )
  $sql$),
  'Activity event idempotency key must be non-blank and unpadded',
  'direct insert rejects tab/newline-padded idempotency_key'
);

set local role service_role;

select is(
  pg_temp.error_of($sql$
    select public.service_append_activity_event(
      'a0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'RPC padded trim fixture',
      'Service append with padded idempotency key still trims.',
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
      'inventory_item',
      'item:padded-rpc',
      null,
      null,
      null,
      '  activity:padded-rpc-1  ',
      '{}'::jsonb,
      null,
      null,
      null
    )
  $sql$),
  null,
  'RPC padded identity keys still trim and record'
);

select is(
  (select idempotency_key from public.activity_events
    where idempotency_key = 'activity:padded-rpc-1'),
  'activity:padded-rpc-1',
  'RPC padded idempotency_key stores the trimmed identity'
);

reset role;

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status, idempotency_key
    ) values (
      'a0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Trimmed identity fixture',
      'Direct insert with already-trimmed idempotency key.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      'activity:padded-ok-1'
    )
  $sql$),
  null,
  'direct insert accepts trimmed identity keys'
);

select is(
  (select idempotency_key from public.activity_events
    where idempotency_key = 'activity:padded-ok-1'),
  'activity:padded-ok-1',
  'trimmed idempotency_key is stored unchanged'
);

select is(
  (select title from public.activity_events
    where idempotency_key = 'activity:padded-ok-1'),
  'Trimmed identity fixture',
  'trimmed identity row retains operator-facing title'
);

select * from finish();
rollback;
