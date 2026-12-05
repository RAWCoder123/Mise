create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' inventory_count_session_workflow_time_evidence.test.sql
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
  ('e1111111-1111-4111-8111-11111111111a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'count-session-workflow-time-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('e0000000-0000-4000-8000-00000000000a', 'Count Session Workflow Time Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('e0000000-0000-4000-8000-00000000000a', 'e1111111-1111-4111-8111-11111111111a', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('e0000000-0000-4000-8000-000000000090', 'e0000000-0000-4000-8000-00000000000a', 'Evidence Co', 'evidence co');

insert into public.inventory_items (
  id, restaurant_id, item_name, category, unit, current_quantity,
  par_level, reorder_threshold, estimated_unit_cost, supplier_id, supplier_name,
  canonical_unit, canonical_quantity_per_unit,
  canonical_unit_verification_status, canonical_unit_verified_at, canonical_unit_verified_by
) values
  (
    'e0000000-0000-4000-8000-000000000091', 'e0000000-0000-4000-8000-00000000000a',
    'Onions', 'Produce', 'lb', 10, 20, 5, 1.5,
    'e0000000-0000-4000-8000-000000000090', 'Evidence Co',
    'g', 453.592, 'verified', now(), 'e1111111-1111-4111-8111-11111111111a'
  );

select has_function(
  'private',
  'enforce_inventory_count_session_workflow_time_evidence',
  'inventory count session workflow time evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.inventory_count_sessions (
      restaurant_id, status, started_by, started_at, submitted_by, note
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'in_progress',
      'e1111111-1111-4111-8111-11111111111a',
      now(),
      'e1111111-1111-4111-8111-11111111111a',
      'null submit time probe'
    )
  $sql$),
  'Inventory count session submit time is required',
  'direct inventory_count_sessions insert cannot mint submitted_by without submitted_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.inventory_count_sessions (
      restaurant_id, status, started_by, started_at, approved_by, note
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'in_progress',
      'e1111111-1111-4111-8111-11111111111a',
      now(),
      'e1111111-1111-4111-8111-11111111111a',
      'null approval time probe'
    )
  $sql$),
  'Inventory count session approval time is required',
  'direct inventory_count_sessions insert cannot mint approved_by without approved_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.inventory_count_sessions (
      restaurant_id, status, started_by, started_at, cancelled_by, note
    ) values (
      'e0000000-0000-4000-8000-00000000000a',
      'in_progress',
      'e1111111-1111-4111-8111-11111111111a',
      now(),
      'e1111111-1111-4111-8111-11111111111a',
      'null cancel time probe'
    )
  $sql$),
  'Inventory count session cancel time is required',
  'direct inventory_count_sessions insert cannot mint cancelled_by without cancelled_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.inventory_count_sessions (
      id, restaurant_id, status, started_by, started_at,
      submitted_by, submitted_at, approved_by, approved_at, note
    ) values (
      'e0000000-0000-4000-8000-0000000000ab',
      'e0000000-0000-4000-8000-00000000000a',
      'approved',
      'e1111111-1111-4111-8111-11111111111a',
      now(),
      'e1111111-1111-4111-8111-11111111111a',
      now(),
      'e1111111-1111-4111-8111-11111111111a',
      now(),
      'attributed approved pair probe'
    )
  $sql$),
  null,
  'direct inventory_count_sessions insert with matching actor/time pairs remains allowed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.inventory_count_sessions (
      id, restaurant_id, status, started_by, started_at, cancelled_by, cancelled_at, note
    ) values (
      'e0000000-0000-4000-8000-0000000000aa',
      'e0000000-0000-4000-8000-00000000000a',
      'cancelled',
      'e1111111-1111-4111-8111-11111111111a',
      now(),
      'e1111111-1111-4111-8111-11111111111a',
      now(),
      'attributed cancelled pair probe'
    )
  $sql$),
  null,
  'direct inventory_count_sessions insert with cancelled_by and cancelled_at remains allowed'
);

select is(
  pg_temp.error_of($sql$
    select private.service_begin_inventory_count_session(
      'e1111111-1111-4111-8111-11111111111a',
      'e0000000-0000-4000-8000-00000000000a',
      'rpc workflow time probe'
    )
  $sql$),
  null,
  'service_begin_inventory_count_session still opens an in_progress session'
);

select ok(
  exists (
    select 1
    from public.inventory_count_sessions
    where restaurant_id = 'e0000000-0000-4000-8000-00000000000a'
      and status = 'in_progress'
      and submitted_by is null
      and approved_by is null
      and cancelled_by is null
      and submitted_at is null
      and approved_at is null
      and cancelled_at is null
      and note = 'rpc workflow time probe'
  ),
  'begin RPC leaves workflow actor/time columns null on in_progress'
);

select is(
  pg_temp.error_of($sql$
    insert into public.inventory_count_sessions (
      id, restaurant_id, status, started_by, started_at, note
    ) values (
      'e0000000-0000-4000-8000-0000000000ac',
      'e0000000-0000-4000-8000-00000000000a',
      'in_progress',
      'e1111111-1111-4111-8111-11111111111a',
      now(),
      'null-actor in_progress remains allowed'
    )
  $sql$),
  null,
  'direct in_progress insert without workflow actors remains allowed'
);

-- Account-deletion anonymization clears actors via UPDATE and must keep times.
update public.inventory_count_sessions
set approved_by = null
where id = 'e0000000-0000-4000-8000-0000000000ab';

select is(
  (
    select approved_by is null and approved_at is not null
    from public.inventory_count_sessions
    where id = 'e0000000-0000-4000-8000-0000000000ab'
  ),
  true,
  'anonymization UPDATE may clear approved_by while preserving approved_at'
);

select * from finish();
rollback;
