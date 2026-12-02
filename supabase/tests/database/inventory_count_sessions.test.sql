begin;
select plan(8);

select has_table('public', 'inventory_count_sessions', 'inventory_count_sessions exists');
select has_table('public', 'inventory_count_lines', 'inventory_count_lines exists');

select policies_are(
  'public',
  'inventory_count_sessions',
  ARRAY['Members can read inventory count sessions']
);

select policies_are(
  'public',
  'inventory_count_lines',
  ARRAY['Members can read inventory count lines']
);

-- Use has_function_privilege only. Older local pgTAP builds lack the multi-arg
-- privilege-array helper that previously aborted this file after four
-- assertions and left the suite red.
select is(
  has_function_privilege(
    'service_role',
    'public.service_begin_inventory_count_session(uuid,uuid,text)',
    'EXECUTE'
  ),
  true,
  'count session begin is executable by service_role'
);
select is(
  has_function_privilege(
    'authenticated',
    'public.service_begin_inventory_count_session(uuid,uuid,text)',
    'EXECUTE'
  ),
  false,
  'authenticated cannot begin count sessions through the service boundary'
);

select is(
  has_function_privilege(
    'service_role',
    'public.service_approve_inventory_count_session(uuid,uuid,uuid,bigint,jsonb,jsonb)',
    'EXECUTE'
  ),
  true,
  'count session approve is executable by service_role'
);
select is(
  has_function_privilege(
    'authenticated',
    'public.service_approve_inventory_count_session(uuid,uuid,uuid,bigint,jsonb,jsonb)',
    'EXECUTE'
  ),
  false,
  'authenticated cannot approve count sessions through the service boundary'
);

select * from finish();
rollback;
