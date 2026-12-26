create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_agent_run_failure_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(8);

create or replace function pg_temp.error_of(statement text)
returns text language plpgsql as $$
begin execute statement; return null;
exception when others then return sqlerrm;
end;
$$;

select has_function(
  'private',
  'enforce_outreach_agent_run_failure_evidence',
  'outreach agent run failure evidence guard exists'
);

-- Soft-seq alone-OK #1664 / draft #1329 completed_at: stamp completed_at on
-- failed null/blank-reject fixtures so completed_at (alphabetically earlier
-- trigger) cannot shadow this tip's exact error message.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_agent_runs (
      trigger_type, status, completed_at
    ) values (
      'manual', 'failed', now()
    )
  $sql$),
  'Outreach agent run failure evidence is required',
  'direct outreach_agent_runs insert cannot mint failed status without error_summary'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_agent_runs (
      trigger_type, status, error_summary, completed_at
    ) values (
      'scheduled', 'failed', '   ', now()
    )
  $sql$),
  'Outreach agent run failure evidence is required',
  'direct outreach_agent_runs insert cannot mint failed status with blank error_summary'
);

-- Soft-seq onto tip #1811: stamp completed_at on failed/completed success
-- fixtures for coexistence with alone-OK #1664 / draft #1329. Soft-seq dual leave-alone:
-- failed null/blank-reject fixtures also stamp completed_at so tip #1812's
-- exact error_summary message is not shadowed.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_agent_runs (
      id, trigger_type, status, error_summary, completed_at
    ) values (
      'c0000000-0000-4000-8000-000000000001',
      'manual', 'failed',
      'campaign_claim_rpc_unavailable',
      now()
    )
  $sql$),
  null,
  'direct outreach_agent_runs insert with error_summary remains allowed for failed status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_agent_runs (
      id, trigger_type, status
    ) values (
      'c0000000-0000-4000-8000-000000000002',
      'manual', 'running'
    )
  $sql$),
  null,
  'direct outreach_agent_runs insert can open running without failure evidence'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_agent_runs (
      id, trigger_type, status, campaigns_checked, completed_at
    ) values (
      'c0000000-0000-4000-8000-000000000003',
      'scheduled', 'completed', 2, now()
    )
  $sql$),
  null,
  'direct outreach_agent_runs insert can mint completed status without failure evidence'
);

insert into public.outreach_agent_runs (
  id, trigger_type, status
) values (
  'c0000000-0000-4000-8000-000000000004',
  'manual', 'running'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_agent_runs
    set status = 'failed',
      error_summary = 'campaign_claim_rpc_unavailable',
      completed_at = now()
    where id = 'c0000000-0000-4000-8000-000000000004'
      and status = 'running'
  $sql$),
  null,
  'failure UPDATE with evidence remains allowed (INSERT-only tip)'
);

-- Second UPDATE escape: reuse the running insert that was allowed above
-- (id ...0002) and fail it without error_summary.
select is(
  pg_temp.error_of($sql$
    update public.outreach_agent_runs
    set status = 'failed',
      completed_at = now()
    where id = 'c0000000-0000-4000-8000-000000000002'
      and status = 'running'
  $sql$),
  null,
  'failure UPDATE without error_summary remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
