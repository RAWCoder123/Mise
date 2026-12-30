create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' inventory_count_session_workflow_time_actor_evidence.test.sql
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
  ('a1111111-1111-4111-8111-11111111111a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'count-session-time-actor-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('a0000000-0000-4000-8000-00000000000a', 'Count Session Time Actor Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('a0000000-0000-4000-8000-00000000000a', 'a1111111-1111-4111-8111-11111111111a', 'manager', 'active');

select has_function(
  'private',
  'enforce_inventory_count_session_workflow_time_actor_evidence',
  'inventory count session workflow time actor evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.inventory_count_sessions (
      restaurant_id, status, started_by, started_at, submitted_at, note
    ) values (
      'a0000000-0000-4000-8000-00000000000a',
      'in_progress',
      'a1111111-1111-4111-8111-11111111111a',
      '2026-11-30T03:00:00Z'::timestamptz,
      '2026-11-30T03:05:00Z'::timestamptz,
      'null submitted_by on in_progress probe'
    )
  $sql$),
  'Inventory count session submitter is required',
  'direct inventory_count_sessions insert cannot mint submitted_at without submitted_by on in_progress'
);

select is(
  pg_temp.error_of($sql$
    insert into public.inventory_count_sessions (
      restaurant_id, status, started_by, started_at, approved_at, note
    ) values (
      'a0000000-0000-4000-8000-00000000000a',
      'in_progress',
      'a1111111-1111-4111-8111-11111111111a',
      '2026-11-30T03:00:00Z'::timestamptz,
      '2026-11-30T03:05:00Z'::timestamptz,
      'null approved_by on in_progress probe'
    )
  $sql$),
  'Inventory count session approver is required',
  'direct inventory_count_sessions insert cannot mint approved_at without approved_by on in_progress'
);

select is(
  pg_temp.error_of($sql$
    insert into public.inventory_count_sessions (
      restaurant_id, status, started_by, started_at, cancelled_at, note
    ) values (
      'a0000000-0000-4000-8000-00000000000a',
      'in_progress',
      'a1111111-1111-4111-8111-11111111111a',
      '2026-11-30T03:00:00Z'::timestamptz,
      '2026-11-30T03:05:00Z'::timestamptz,
      'null cancelled_by on in_progress probe'
    )
  $sql$),
  'Inventory count session canceller is required',
  'direct inventory_count_sessions insert cannot mint cancelled_at without cancelled_by on in_progress'
);

select is(
  pg_temp.error_of($sql$
    insert into public.inventory_count_sessions (
      restaurant_id, status, started_by, started_at, submitted_at, note
    ) values (
      'a0000000-0000-4000-8000-00000000000a',
      'submitted',
      'a1111111-1111-4111-8111-11111111111a',
      '2026-11-30T03:00:00Z'::timestamptz,
      '2026-11-30T03:05:00Z'::timestamptz,
      'null submitted_by on submitted probe'
    )
  $sql$),
  'Inventory count session submitter is required',
  'direct inventory_count_sessions insert cannot mint submitted_at without submitted_by on submitted'
);

select is(
  pg_temp.error_of($sql$
    insert into public.inventory_count_sessions (
      id, restaurant_id, status, started_by, started_at,
      submitted_by, submitted_at, approved_by, approved_at, note
    ) values (
      'a0000000-0000-4000-8000-0000000000ac',
      'a0000000-0000-4000-8000-00000000000a',
      'approved',
      'a1111111-1111-4111-8111-11111111111a',
      '2026-11-30T03:00:00Z'::timestamptz,
      'a1111111-1111-4111-8111-11111111111a',
      '2026-11-30T03:10:00Z'::timestamptz,
      'a1111111-1111-4111-8111-11111111111a',
      '2026-11-30T03:20:00Z'::timestamptz,
      'stamped approved pair probe'
    )
  $sql$),
  null,
  'direct inventory_count_sessions insert with matching submit/approve actor/time pairs remains allowed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.inventory_count_sessions (
      id, restaurant_id, status, started_by, started_at,
      cancelled_by, cancelled_at, note
    ) values (
      'a0000000-0000-4000-8000-0000000000ad',
      'a0000000-0000-4000-8000-00000000000a',
      'cancelled',
      'a1111111-1111-4111-8111-11111111111a',
      '2026-11-30T03:00:00Z'::timestamptz,
      'a1111111-1111-4111-8111-11111111111a',
      '2026-11-30T03:15:00Z'::timestamptz,
      'stamped cancelled pair probe'
    )
  $sql$),
  null,
  'direct inventory_count_sessions insert with cancelled_by and cancelled_at remains allowed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.inventory_count_sessions (
      id, restaurant_id, status, started_by, started_at, note
    ) values (
      'a0000000-0000-4000-8000-0000000000aa',
      'a0000000-0000-4000-8000-00000000000a',
      'in_progress',
      'a1111111-1111-4111-8111-11111111111a',
      '2026-11-30T03:00:00Z'::timestamptz,
      'null-time in_progress fixture'
    )
  $sql$),
  null,
  'direct in_progress insert without workflow times remains allowed'
);

select is(
  pg_temp.error_of($sql$
    update public.inventory_count_sessions
    set approved_by = null
    where id = 'a0000000-0000-4000-8000-0000000000ac'
  $sql$),
  null,
  'anonymization UPDATE may clear approved_by while preserving approved_at (INSERT-only tip)'
);

select is(
  (
    select (approved_by is null and approved_at is not null)
    from public.inventory_count_sessions
    where id = 'a0000000-0000-4000-8000-0000000000ac'
  ),
  true,
  'anonymization UPDATE clears approved_by while preserving approved_at'
);

select * from finish();
rollback;
