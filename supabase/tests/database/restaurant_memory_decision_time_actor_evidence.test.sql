create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' restaurant_memory_decision_time_actor_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(10);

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
   'authenticated', 'authenticated', 'restaurant-memory-time-actor-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('d0000000-0000-4000-8000-00000000000d', 'Restaurant Memory Time Actor Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('d0000000-0000-4000-8000-00000000000d', 'd1111111-1111-4111-8111-11111111111d', 'manager', 'active');

select has_function(
  'private',
  'enforce_restaurant_memory_decision_time_actor_evidence',
  'restaurant memory decision time actor evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source, status,
      corrected_at, dedupe_key
    ) values (
      'd0000000-0000-4000-8000-00000000000d',
      'waste_pattern', 'null corrected_by on active probe', '[]'::jsonb, 0.5,
      now(), now(), 'restaurant', 'operator_decision', 'active',
      '2026-11-30T04:00:00Z'::timestamptz,
      'memory-time-actor-active-null-actor'
    )
  $sql$),
  'Restaurant memory decision actor is required',
  'direct restaurant_memories insert cannot mint corrected_at without corrected_by on active'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source, status,
      corrected_at, dedupe_key
    ) values (
      'd0000000-0000-4000-8000-00000000000d',
      'waste_pattern', 'null corrected_by on corrected probe', '[]'::jsonb, 0.5,
      now(), now(), 'restaurant', 'operator_decision', 'corrected',
      '2026-11-30T04:00:00Z'::timestamptz,
      'memory-time-actor-corrected-null-actor'
    )
  $sql$),
  'Restaurant memory decision actor is required',
  'direct restaurant_memories insert cannot mint corrected_at without corrected_by on corrected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source, status,
      corrected_at, dedupe_key
    ) values (
      'd0000000-0000-4000-8000-00000000000d',
      'waste_pattern', 'null corrected_by on dismissed probe', '[]'::jsonb, 0.5,
      now(), now(), 'restaurant', 'operator_decision', 'dismissed',
      '2026-11-30T04:00:00Z'::timestamptz,
      'memory-time-actor-dismissed-null-actor'
    )
  $sql$),
  'Restaurant memory decision actor is required',
  'direct restaurant_memories insert cannot mint corrected_at without corrected_by on dismissed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      id, restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source, status,
      corrected_by, corrected_at, dedupe_key
    ) values (
      'd0000000-0000-4000-8000-0000000000db',
      'd0000000-0000-4000-8000-00000000000d',
      'waste_pattern', 'stamped pair on corrected', '[]'::jsonb, 0.5,
      now(), now(), 'restaurant', 'operator_decision', 'corrected',
      'd1111111-1111-4111-8111-11111111111d', '2026-11-30T04:00:00Z'::timestamptz,
      'memory-time-actor-stamped-corrected'
    )
  $sql$),
  null,
  'direct restaurant_memories insert with matching actor and time remains allowed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      id, restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source, status, dedupe_key
    ) values (
      'd0000000-0000-4000-8000-0000000000da',
      'd0000000-0000-4000-8000-00000000000d',
      'waste_pattern', 'null-time active fixture', '[]'::jsonb, 0.5,
      now(), now(), 'restaurant', 'supplier_delivery_outcomes', 'active',
      'memory-time-actor-active-null-time'
    )
  $sql$),
  null,
  'direct restaurant_memories insert without correction times remains allowed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      id, restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source, status,
      corrected_by, dedupe_key
    ) values (
      'd0000000-0000-4000-8000-0000000000dc',
      'd0000000-0000-4000-8000-00000000000d',
      'waste_pattern', 'actor without time remains allowed', '[]'::jsonb, 0.5,
      now(), now(), 'restaurant', 'operator_decision', 'active',
      'd1111111-1111-4111-8111-11111111111d',
      'memory-time-actor-actor-without-time'
    )
  $sql$),
  'Restaurant memory correction time is required',
  'tip coexistence: companion actor⇒time tip rejects corrected_by without corrected_at'
);

select is(
  pg_temp.error_of($sql$
    update public.restaurant_memories
    set corrected_by = null
    where id = 'd0000000-0000-4000-8000-0000000000db'
  $sql$),
  null,
  'anonymization UPDATE may clear corrected_by while preserving corrected_at (INSERT-only tip)'
);

select is(
  (
    select (corrected_by is null and corrected_at is not null)
    from public.restaurant_memories
    where id = 'd0000000-0000-4000-8000-0000000000db'
  ),
  true,
  'anonymization UPDATE clears corrected_by while preserving corrected_at'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'd1111111-1111-4111-8111-11111111111d', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is(
  pg_temp.error_of($sql$
    select public.update_restaurant_memory(
      'd0000000-0000-4000-8000-00000000000d',
      'd0000000-0000-4000-8000-0000000000da',
      'corrected',
      'Keep Thursday prep lower than the learned pattern.'
    )
  $sql$),
  null,
  'hosted update_restaurant_memory can correct an active memory (INSERT-only tip)'
);

reset role;

select * from finish();
rollback;
