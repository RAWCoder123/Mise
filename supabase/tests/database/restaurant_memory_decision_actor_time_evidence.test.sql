create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' restaurant_memory_decision_actor_time_evidence.test.sql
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
  ('c1111111-1111-4111-8111-11111111111c', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'restaurant-memory-actor-time-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('c0000000-0000-4000-8000-00000000000c', 'Restaurant Memory Actor Time Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('c0000000-0000-4000-8000-00000000000c', 'c1111111-1111-4111-8111-11111111111c', 'manager', 'active');

select has_function(
  'private',
  'enforce_restaurant_memory_decision_actor_time_evidence',
  'restaurant memory decision actor time evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source, status,
      corrected_by, dedupe_key
    ) values (
      'c0000000-0000-4000-8000-00000000000c',
      'waste_pattern', 'null corrected_at on active probe', '[]'::jsonb, 0.5,
      now(), now(), 'restaurant', 'operator_decision', 'active',
      'c1111111-1111-4111-8111-11111111111c',
      'memory-actor-time-active-null-time'
    )
  $sql$),
  'Restaurant memory correction time is required',
  'direct restaurant_memories insert cannot mint corrected_by without corrected_at on active'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source, status,
      corrected_by, dedupe_key
    ) values (
      'c0000000-0000-4000-8000-00000000000c',
      'waste_pattern', 'null corrected_at on corrected probe', '[]'::jsonb, 0.5,
      now(), now(), 'restaurant', 'operator_decision', 'corrected',
      'c1111111-1111-4111-8111-11111111111c',
      'memory-actor-time-corrected-null-time'
    )
  $sql$),
  'Restaurant memory correction time is required',
  'direct restaurant_memories insert cannot mint corrected_by without corrected_at on corrected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      id, restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source, status, dedupe_key
    ) values (
      'c0000000-0000-4000-8000-0000000000ca',
      'c0000000-0000-4000-8000-00000000000c',
      'waste_pattern', 'null-actor active fixture', '[]'::jsonb, 0.5,
      now(), now(), 'restaurant', 'supplier_delivery_outcomes', 'active',
      'memory-actor-time-active-null-actor'
    )
  $sql$),
  null,
  'direct restaurant_memories insert can open active status without corrected_by'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      id, restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source, status,
      corrected_by, corrected_at, dedupe_key
    ) values (
      'c0000000-0000-4000-8000-0000000000cb',
      'c0000000-0000-4000-8000-00000000000c',
      'waste_pattern', 'stamped pair on corrected', '[]'::jsonb, 0.5,
      now(), now(), 'restaurant', 'operator_decision', 'corrected',
      'c1111111-1111-4111-8111-11111111111c', '2026-11-30T00:00:00Z'::timestamptz,
      'memory-actor-time-stamped-corrected'
    )
  $sql$),
  null,
  'direct restaurant_memories insert with matching actor and time remains allowed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      id, restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source, status,
      corrected_at, dedupe_key
    ) values (
      'c0000000-0000-4000-8000-0000000000cc',
      'c0000000-0000-4000-8000-00000000000c',
      'waste_pattern', 'time without actor remains allowed', '[]'::jsonb, 0.5,
      now(), now(), 'restaurant', 'operator_decision', 'active',
      '2026-11-30T00:00:00Z'::timestamptz,
      'memory-actor-time-time-without-actor'
    )
  $sql$),
  'Restaurant memory decision actor is required',
  'tip coexistence: companion time⇒actor tip rejects corrected_at without corrected_by'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'c1111111-1111-4111-8111-11111111111c', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is(
  pg_temp.error_of($sql$
    select public.update_restaurant_memory(
      'c0000000-0000-4000-8000-00000000000c',
      'c0000000-0000-4000-8000-0000000000ca',
      'corrected',
      'Keep Thursday prep lower than the learned pattern.'
    )
  $sql$),
  null,
  'hosted update_restaurant_memory can correct an active memory (INSERT-only tip)'
);

reset role;

select is(
  (
    select (corrected_by is not null and corrected_at is not null)
    from public.restaurant_memories
    where id = 'c0000000-0000-4000-8000-0000000000ca'
  ),
  true,
  'accepted update_restaurant_memory stamps corrected_by and corrected_at together'
);

select is(
  pg_temp.error_of($sql$
    delete from auth.users
    where id = 'c1111111-1111-4111-8111-11111111111c'
  $sql$),
  null,
  'account deletion remains allowed after restaurant_memories history exists'
);

select is(
  (
    select count(*)
    from public.restaurant_memories
    where restaurant_id = 'c0000000-0000-4000-8000-00000000000c'
      and id = 'c0000000-0000-4000-8000-0000000000cb'
      and corrected_by is null
      and corrected_at is not null
      and status = 'corrected'
  ),
  1::bigint,
  'account deletion anonymizes decision actors while preserving corrected_at'
);

select * from finish();
rollback;
