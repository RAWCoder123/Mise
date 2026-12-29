create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' activity_event_related_entity_id_padded_identity_key_evidence.test.sql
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
  ('c1111111-1111-4111-8111-11111111111c', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-activity-related-entity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('c0000000-0000-4000-8000-00000000000a', 'Padded Activity Related Entity Kitchen A', 'Cafe', 'UTC'),
  ('c0000000-0000-4000-8000-00000000000b', 'Padded Activity Related Entity Kitchen B', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('c0000000-0000-4000-8000-00000000000a', 'c1111111-1111-4111-8111-11111111111c', 'manager', 'active'),
  ('c0000000-0000-4000-8000-00000000000b', 'c1111111-1111-4111-8111-11111111111c', 'manager', 'active');

select has_function(
  'private',
  'enforce_activity_event_related_entity_id_padded_identity_key_evidence',
  'padded activity event related_entity_id identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      related_entity_type, related_entity_id, idempotency_key
    ) values (
      'c0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Padded related entity id fixture',
      'Direct insert with space-padded related_entity_id.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      'inventory_item',
      '  entity:padded-1  ',
      'activity:related-padded-1'
    )
  $sql$),
  'Activity event related entity id must be unpadded',
  'direct insert rejects padded related_entity_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      related_entity_type, related_entity_id, idempotency_key
    ) values (
      'c0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Tab-padded related entity id fixture',
      'Direct insert with tab/newline-padded related_entity_id.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      'inventory_item',
      E'\tentity:padded-2\n',
      'activity:related-padded-2'
    )
  $sql$),
  'Activity event related entity id must be unpadded',
  'direct insert rejects tab/newline-padded related_entity_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      related_entity_type, related_entity_id, idempotency_key
    ) values (
      'c0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Trimmed related entity id fixture',
      'Direct insert with already-trimmed related_entity_id.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      'inventory_item',
      'entity:trimmed-3',
      'activity:related-trimmed-3'
    )
  $sql$),
  null,
  'direct insert accepts trimmed related_entity_id'
);

select is(
  (select related_entity_id from public.activity_events
    where idempotency_key = 'activity:related-trimmed-3'),
  'entity:trimmed-3',
  'trimmed related_entity_id is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      related_entity_type, related_entity_id, idempotency_key
    ) values (
      'c0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Null related entity id fixture',
      'Direct insert with null related_entity_id.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      'inventory_item',
      null,
      'activity:related-null-4'
    )
  $sql$),
  null,
  'direct insert accepts null related_entity_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      related_entity_type, related_entity_id, idempotency_key
    ) values (
      'c0000000-0000-4000-8000-00000000000b',
      'inventory_risk_detected',
      'inventory',
      'Padded twin related entity id fixture',
      'Padded twin of an existing trimmed related_entity_id.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      'inventory_item',
      '  entity:trimmed-3  ',
      'activity:related-padded-twin-5'
    )
  $sql$),
  'Activity event related entity id must be unpadded',
  'padded twin of an existing trimmed related_entity_id is rejected by shape'
);

select is(
  (select count(*)::integer from public.activity_events
    where btrim(coalesce(related_entity_id, '')) = 'entity:trimmed-3'),
  1,
  'only the trimmed related_entity_id exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      related_entity_type, related_entity_id, idempotency_key
    ) values (
      'c0000000-0000-4000-8000-00000000000b',
      'inventory_risk_detected',
      'inventory',
      'Whitespace-only related entity id fixture',
      'Direct insert with whitespace-only related_entity_id.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      'inventory_item',
      '   ',
      'activity:related-whitespace-6'
    )
  $sql$),
  'Activity event related entity id must be unpadded',
  'direct insert rejects whitespace-only related_entity_id'
);

set local role service_role;

select is(
  pg_temp.error_of($sql$
    select public.service_append_activity_event(
      'c0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'RPC padded trim fixture',
      'Service append with padded related_entity_id still trims.',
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
      '  entity:rpc-padded-7  ',
      null,
      null,
      null,
      'activity:related-rpc-7',
      '{}'::jsonb,
      null,
      null,
      null
    )
  $sql$),
  null,
  'RPC padded related_entity_id still trims and records'
);

select is(
  (select related_entity_id from public.activity_events
    where idempotency_key = 'activity:related-rpc-7'),
  'entity:rpc-padded-7',
  'RPC padded related_entity_id stores the trimmed identity'
);

reset role;

select * from finish();
rollback;
