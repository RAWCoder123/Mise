create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' recalculation_padded_identity_key_evidence.test.sql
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
  ('e1111111-1111-4111-8111-11111111111e', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-recalculation-identity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('e0000000-0000-4000-8000-00000000000e', 'Padded Recalculation Identity Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('e0000000-0000-4000-8000-00000000000e', 'e1111111-1111-4111-8111-11111111111e', 'manager', 'active');

select has_function(
  'private',
  'enforce_recalculation_padded_identity_key_evidence',
  'padded recalculation identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.recalculation_runs (
      restaurant_id, cycle, operating_date, status, attempt, job_name,
      monitoring_owner, started_at, completed_at, duration_ms, timed_out,
      cycle_key, idempotency_key, recorded_by
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'daily_open', '2026-11-30', 'succeeded', 1, 'recalculation.daily_open',
      'manager', '2026-11-30T09:30:00Z', '2026-11-30T09:30:04Z', 4000, false,
      '  recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:daily_open  ',
      'recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:daily_open:attempt-1',
      'e1111111-1111-4111-8111-11111111111e'
    )
  $sql$),
  'Recalculation run cycle key must be non-blank and unpadded',
  'direct insert rejects padded cycle_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.recalculation_runs (
      restaurant_id, cycle, operating_date, status, attempt, job_name,
      monitoring_owner, started_at, completed_at, duration_ms, timed_out,
      cycle_key, idempotency_key, recorded_by
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'daily_open', '2026-11-30', 'succeeded', 1, 'recalculation.daily_open',
      'manager', '2026-11-30T09:30:00Z', '2026-11-30T09:30:04Z', 4000, false,
      'recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:daily_open',
      '  recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:daily_open:attempt-1  ',
      'e1111111-1111-4111-8111-11111111111e'
    )
  $sql$),
  'Recalculation run idempotency key must be non-blank and unpadded',
  'direct insert rejects padded idempotency_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.recalculation_runs (
      restaurant_id, cycle, operating_date, status, attempt, job_name,
      monitoring_owner, started_at, completed_at, duration_ms, timed_out,
      cycle_key, idempotency_key, recorded_by
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'daily_open', '2026-11-30', 'succeeded', 1, 'recalculation.daily_open',
      'manager', '2026-11-30T09:30:00Z', '2026-11-30T09:30:04Z', 4000, false,
      E'\trecalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:daily_open\n',
      'recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:daily_open:attempt-tab',
      'e1111111-1111-4111-8111-11111111111e'
    )
  $sql$),
  'Recalculation run cycle key must be non-blank and unpadded',
  'direct insert rejects tab/newline-padded cycle_key'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'e1111111-1111-4111-8111-11111111111e', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is(
  pg_temp.error_of($sql$
    select public.record_recalculation_run(
      'e0000000-0000-4000-8000-00000000000e',
      'daily_open', '2026-11-30', 'succeeded', 1::smallint,
      'recalculation.daily_open', 'manager',
      '2026-11-30T09:30:00Z', '2026-11-30T09:30:04Z', 4000, false, null,
      '  recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:daily_open  ',
      '  recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:daily_open:attempt-1  '
    )
  $sql$),
  null,
  'RPC padded identity keys still trim and record'
);

select is(
  (select cycle_key from public.recalculation_runs
    where idempotency_key =
      'recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:daily_open:attempt-1'),
  'recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:daily_open',
  'RPC padded cycle_key stores the trimmed identity'
);

select is(
  (select idempotency_key from public.recalculation_runs
    where cycle_key =
      'recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:daily_open'
      and attempt = 1),
  'recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:daily_open:attempt-1',
  'RPC padded idempotency_key stores the trimmed identity'
);

reset role;

select is(
  pg_temp.error_of($sql$
    insert into public.recalculation_runs (
      restaurant_id, cycle, operating_date, status, attempt, job_name,
      monitoring_owner, started_at, completed_at, duration_ms, timed_out,
      cycle_key, idempotency_key, recorded_by
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'mid_shift', '2026-11-30', 'succeeded', 1, 'recalculation.mid_shift',
      'manager', '2026-11-30T14:00:00Z', '2026-11-30T14:00:03Z', 3000, false,
      'recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:mid_shift',
      'recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:mid_shift:attempt-1',
      'e1111111-1111-4111-8111-11111111111e'
    )
  $sql$),
  null,
  'direct insert accepts trimmed identity keys'
);

select is(
  (select cycle_key from public.recalculation_runs
    where idempotency_key =
      'recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:mid_shift:attempt-1'),
  'recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:mid_shift',
  'trimmed cycle_key is stored unchanged'
);

select is(
  (select idempotency_key from public.recalculation_runs
    where cycle_key =
      'recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:mid_shift'
      and attempt = 1),
  'recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:mid_shift:attempt-1',
  'trimmed idempotency_key is stored unchanged'
);

select * from finish();
rollback;
