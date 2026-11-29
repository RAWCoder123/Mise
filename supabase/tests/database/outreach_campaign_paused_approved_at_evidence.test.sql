create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_campaign_paused_approved_at_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(9);

create or replace function pg_temp.error_of(statement text)
returns text language plpgsql as $$
begin execute statement; return null;
exception when others then return sqlerrm;
end;
$$;

select has_function(
  'private',
  'enforce_outreach_campaign_paused_approved_at_evidence',
  'outreach campaign paused approved_at evidence guard exists'
);

-- Soft contested merge with #1343: stamp activated_at on fail fixtures so the
-- paused activated_at tip does not shadow this tip's exact error.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_campaigns (
      id, name, sender_name, sender_email, reply_to, company_postal_address,
      audience_description, value_proposition, status, activated_at
    ) values (
      'd1100000-0000-4000-8000-000000000001',
      'Outreach Paused Approved-At Evidence Paused Null',
      'Mise Ops',
      'ops-paused-approved-at-null@mise.test',
      'ops-paused-approved-at-null@mise.test',
      '100 Kitchen Lane, Austin, TX 78701',
      'Independent restaurants that need inventory ops',
      'Calm operating intelligence for independent restaurants',
      'paused',
      now()
    )
  $sql$),
  'Outreach campaign approval time is required for paused status',
  'direct outreach_campaigns insert cannot mint paused status without approved_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_campaigns (
      id, name, sender_name, sender_email, reply_to, company_postal_address,
      audience_description, value_proposition, status, approved_at, activated_at
    ) values (
      'd1100000-0000-4000-8000-000000000002',
      'Outreach Paused Approved-At Evidence Paused Ok',
      'Mise Ops',
      'ops-paused-approved-at-ok@mise.test',
      'ops-paused-approved-at-ok@mise.test',
      '100 Kitchen Lane, Austin, TX 78701',
      'Independent restaurants that need inventory ops',
      'Calm operating intelligence for independent restaurants',
      'paused',
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_campaigns insert with approved_at remains allowed for paused status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_campaigns (
      id, name, sender_name, sender_email, reply_to, company_postal_address,
      audience_description, value_proposition, status
    ) values (
      'd1100000-0000-4000-8000-000000000003',
      'Outreach Paused Approved-At Evidence Draft',
      'Mise Ops',
      'ops-paused-approved-at-draft@mise.test',
      'ops-paused-approved-at-draft@mise.test',
      '100 Kitchen Lane, Austin, TX 78701',
      'Independent restaurants that need inventory ops',
      'Calm operating intelligence for independent restaurants',
      'draft'
    )
  $sql$),
  null,
  'direct outreach_campaigns insert can open draft without approval time'
);

-- Soft CHECK requires approved_at when status = 'active'. Stamp approved_at so
-- this tip (not the soft CHECK) is the boundary under test, and prove active
-- remains outside this tip (#1332 / soft CHECK own that gap).
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_campaigns (
      id, name, sender_name, sender_email, reply_to, company_postal_address,
      audience_description, value_proposition, status, approved_at
    ) values (
      'd1100000-0000-4000-8000-000000000004',
      'Outreach Paused Approved-At Evidence Active',
      'Mise Ops',
      'ops-paused-approved-at-active@mise.test',
      'ops-paused-approved-at-active@mise.test',
      '100 Kitchen Lane, Austin, TX 78701',
      'Independent restaurants that need inventory ops',
      'Calm operating intelligence for independent restaurants',
      'active',
      now()
    )
  $sql$),
  null,
  'direct outreach_campaigns insert can mint active with approved_at under this tip'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_campaigns (
      id, name, sender_name, sender_email, reply_to, company_postal_address,
      audience_description, value_proposition, status
    ) values (
      'd1100000-0000-4000-8000-000000000005',
      'Outreach Paused Approved-At Evidence Completed',
      'Mise Ops',
      'ops-paused-approved-at-completed@mise.test',
      'ops-paused-approved-at-completed@mise.test',
      '100 Kitchen Lane, Austin, TX 78701',
      'Independent restaurants that need inventory ops',
      'Calm operating intelligence for independent restaurants',
      'completed'
    )
  $sql$),
  null,
  'direct outreach_campaigns insert can mint completed without approved_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_campaigns (
      id, name, sender_name, sender_email, reply_to, company_postal_address,
      audience_description, value_proposition, status, approved_at, activated_at
    ) values (
      'd1100000-0000-4000-8000-000000000006',
      'Outreach Paused Approved-At Evidence Explicit Null',
      'Mise Ops',
      'ops-paused-approved-at-explicit-null@mise.test',
      'ops-paused-approved-at-explicit-null@mise.test',
      '100 Kitchen Lane, Austin, TX 78701',
      'Independent restaurants that need inventory ops',
      'Calm operating intelligence for independent restaurants',
      'paused',
      null,
      now()
    )
  $sql$),
  'Outreach campaign approval time is required for paused status',
  'direct outreach_campaigns insert cannot mint paused status with explicit null approved_at'
);

insert into public.outreach_campaigns (
  id, name, sender_name, sender_email, reply_to, company_postal_address,
  audience_description, value_proposition, status, approved_at, activated_at
) values (
  'd1100000-0000-4000-8000-000000000007',
  'Outreach Paused Approved-At Evidence Pause Update',
  'Mise Ops',
  'ops-paused-approved-at-pause-update@mise.test',
  'ops-paused-approved-at-pause-update@mise.test',
  '100 Kitchen Lane, Austin, TX 78701',
  'Independent restaurants that need inventory ops',
  'Calm operating intelligence for independent restaurants',
  'active',
  now(),
  now()
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_campaigns
    set status = 'paused',
      updated_at = now()
    where id = 'd1100000-0000-4000-8000-000000000007'
      and status = 'active'
      and approved_at is not null
  $sql$),
  null,
  'pause UPDATE that retains approved_at remains allowed (INSERT-only tip)'
);

insert into public.outreach_campaigns (
  id, name, sender_name, sender_email, reply_to, company_postal_address,
  audience_description, value_proposition, status
) values (
  'd1100000-0000-4000-8000-000000000008',
  'Outreach Paused Approved-At Evidence Update Escape',
  'Mise Ops',
  'ops-paused-approved-at-update-escape@mise.test',
  'ops-paused-approved-at-update-escape@mise.test',
  '100 Kitchen Lane, Austin, TX 78701',
  'Independent restaurants that need inventory ops',
  'Calm operating intelligence for independent restaurants',
  'draft'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_campaigns
    set status = 'paused',
      activated_at = now(),
      updated_at = now()
    where id = 'd1100000-0000-4000-8000-000000000008'
      and status = 'draft'
      and approved_at is null
  $sql$),
  null,
  'pause UPDATE without approved_at remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
