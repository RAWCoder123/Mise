create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' activity_event_related_entity_type_padded_identity_key_evidence.test.sql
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
  ('e1111111-1111-4111-8111-11111111111e', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-activity-related-type-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('e0000000-0000-4000-8000-00000000000a', 'Padded Activity Related Type Kitchen A', 'Cafe', 'UTC'),
  ('e0000000-0000-4000-8000-00000000000b', 'Padded Activity Related Type Kitchen B', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('e0000000-0000-4000-8000-00000000000a', 'e1111111-1111-4111-8111-11111111111e', 'manager', 'active'),
  ('e0000000-0000-4000-8000-00000000000b', 'e1111111-1111-4111-8111-11111111111e', 'manager', 'active');

select has_function(
  'private',
  'enforce_activity_event_related_entity_type_padded_identity_key_evidence',
  'padded activity event related_entity_type identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      related_entity_type, related_entity_id, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Padded related entity type fixture',
      'Direct insert with space-padded related_entity_type.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      '  inventory_item  ',
      'entity:type-padded-1',
      'activity:related-type-padded-1'
    )
  $sql$),
  'Activity event related entity type must be unpadded',
  'direct insert rejects padded related_entity_type'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      related_entity_type, related_entity_id, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Tab-padded related entity type fixture',
      'Direct insert with tab/newline-padded related_entity_type.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      E'\tinventory_item\n',
      'entity:type-padded-2',
      'activity:related-type-padded-2'
    )
  $sql$),
  'Activity event related entity type must be unpadded',
  'direct insert rejects tab/newline-padded related_entity_type'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      related_entity_type, related_entity_id, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Trimmed related entity type fixture',
      'Direct insert with already-trimmed related_entity_type.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      'inventory_item',
      'entity:type-trimmed-3',
      'activity:related-type-trimmed-3'
    )
  $sql$),
  null,
  'direct insert accepts trimmed related_entity_type'
);

select is(
  (select related_entity_type from public.activity_events
    where idempotency_key = 'activity:related-type-trimmed-3'),
  'inventory_item',
  'trimmed related_entity_type is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      related_entity_type, related_entity_id, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'Null related entity type fixture',
      'Direct insert with null related_entity_type.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      null,
      'entity:type-null-4',
      'activity:related-type-null-4'
    )
  $sql$),
  null,
  'direct insert accepts null related_entity_type'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      related_entity_type, related_entity_id, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000b',
      'inventory_risk_detected',
      'inventory',
      'Padded twin related entity type fixture',
      'Padded twin of an existing trimmed related_entity_type.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      '  inventory_item  ',
      'entity:type-padded-twin-5',
      'activity:related-type-padded-twin-5'
    )
  $sql$),
  'Activity event related entity type must be unpadded',
  'padded twin of an existing trimmed related_entity_type is rejected by shape'
);

select is(
  (select count(*)::integer from public.activity_events
    where btrim(coalesce(related_entity_type, '')) = 'inventory_item'),
  1,
  'only the trimmed related_entity_type exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.activity_events (
      restaurant_id, event_type, category, title, summary, occurred_at,
      source, actor_type, trigger_type, autonomy_level, status,
      related_entity_type, related_entity_id, idempotency_key
    ) values (
      'e0000000-0000-4000-8000-00000000000b',
      'inventory_risk_detected',
      'inventory',
      'Whitespace-only related entity type fixture',
      'Direct insert with whitespace-only related_entity_type.',
      now(),
      'mise',
      'mise',
      'inventory_risk',
      2,
      'monitoring',
      '   ',
      'entity:type-whitespace-6',
      'activity:related-type-whitespace-6'
    )
  $sql$),
  'Activity event related entity type must be unpadded',
  'direct insert rejects whitespace-only related_entity_type'
);

set local role service_role;

select is(
  pg_temp.error_of($sql$
    select public.service_append_activity_event(
      'e0000000-0000-4000-8000-00000000000a',
      'inventory_risk_detected',
      'inventory',
      'RPC padded trim fixture',
      'Service append with padded related_entity_type still trims.',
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
      '  inventory_item  ',
      'entity:type-rpc-7',
      null,
      null,
      null,
      'activity:related-type-rpc-7',
      '{}'::jsonb,
      null,
      null,
      null
    )
  $sql$),
  null,
  'RPC padded related_entity_type still trims and records'
);

select is(
  (select related_entity_type from public.activity_events
    where idempotency_key = 'activity:related-type-rpc-7'),
  'inventory_item',
  'RPC padded related_entity_type stores the trimmed identity'
);

reset role;

select * from finish();
rollback;
