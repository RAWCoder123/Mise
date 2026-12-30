create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_campaign_paused_activated_at_evidence.test.sql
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
  'enforce_outreach_campaign_paused_activated_at_evidence',
  'outreach campaign paused activated_at evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_campaigns (
      id, name, sender_name, sender_email, reply_to, company_postal_address,
      audience_description, value_proposition, status, approved_at
    ) values (
      'd1000000-0000-4000-8000-000000000001',
      'Outreach Paused Activated-At Evidence Paused Null',
      'Mise Ops',
      'ops-paused-activated-at-null@mise.test',
      'ops-paused-activated-at-null@mise.test',
      '100 Kitchen Lane, Austin, TX 78701',
      'Independent restaurants that need inventory ops',
      'Calm operating intelligence for independent restaurants',
      'paused',
      now()
    )
  $sql$),
  'Outreach campaign activation time is required for paused status',
  'direct outreach_campaigns insert cannot mint paused status without activated_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_campaigns (
      id, name, sender_name, sender_email, reply_to, company_postal_address,
      audience_description, value_proposition, status, approved_at, activated_at
    ) values (
      'd1000000-0000-4000-8000-000000000002',
      'Outreach Paused Activated-At Evidence Paused Ok',
      'Mise Ops',
      'ops-paused-activated-at-ok@mise.test',
      'ops-paused-activated-at-ok@mise.test',
      '100 Kitchen Lane, Austin, TX 78701',
      'Independent restaurants that need inventory ops',
      'Calm operating intelligence for independent restaurants',
      'paused',
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_campaigns insert with activated_at remains allowed for paused status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_campaigns (
      id, name, sender_name, sender_email, reply_to, company_postal_address,
      audience_description, value_proposition, status
    ) values (
      'd1000000-0000-4000-8000-000000000003',
      'Outreach Paused Activated-At Evidence Draft',
      'Mise Ops',
      'ops-paused-activated-at-draft@mise.test',
      'ops-paused-activated-at-draft@mise.test',
      '100 Kitchen Lane, Austin, TX 78701',
      'Independent restaurants that need inventory ops',
      'Calm operating intelligence for independent restaurants',
      'draft'
    )
  $sql$),
  null,
  'direct outreach_campaigns insert can open draft without activation time'
);

-- Soft CHECK requires approved_at when status = 'active'. Soft contested merge with tip #1684:
-- stamp activated_at on active leave-alone so tip #1778 / #1684 does not shadow
-- this tip's leave-alone when both land alongside this INSERT-only tip. Active
-- without activated_at remains owned by #1778 / #1684; this tip only proves
-- active with activation time remains outside its paused fail boundary.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_campaigns (
      id, name, sender_name, sender_email, reply_to, company_postal_address,
      audience_description, value_proposition, status, approved_at, activated_at
    ) values (
      'd1000000-0000-4000-8000-000000000004',
      'Outreach Paused Activated-At Evidence Active',
      'Mise Ops',
      'ops-paused-activated-at-active@mise.test',
      'ops-paused-activated-at-active@mise.test',
      '100 Kitchen Lane, Austin, TX 78701',
      'Independent restaurants that need inventory ops',
      'Calm operating intelligence for independent restaurants',
      'active',
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_campaigns insert can mint active with activated_at under this tip'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_campaigns (
      id, name, sender_name, sender_email, reply_to, company_postal_address,
      audience_description, value_proposition, status
    ) values (
      'd1000000-0000-4000-8000-000000000005',
      'Outreach Paused Activated-At Evidence Completed',
      'Mise Ops',
      'ops-paused-activated-at-completed@mise.test',
      'ops-paused-activated-at-completed@mise.test',
      '100 Kitchen Lane, Austin, TX 78701',
      'Independent restaurants that need inventory ops',
      'Calm operating intelligence for independent restaurants',
      'completed'
    )
  $sql$),
  null,
  'direct outreach_campaigns insert can mint completed without activated_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_campaigns (
      id, name, sender_name, sender_email, reply_to, company_postal_address,
      audience_description, value_proposition, status, approved_at, activated_at
    ) values (
      'd1000000-0000-4000-8000-000000000006',
      'Outreach Paused Activated-At Evidence Explicit Null',
      'Mise Ops',
      'ops-paused-activated-at-explicit-null@mise.test',
      'ops-paused-activated-at-explicit-null@mise.test',
      '100 Kitchen Lane, Austin, TX 78701',
      'Independent restaurants that need inventory ops',
      'Calm operating intelligence for independent restaurants',
      'paused',
      now(),
      null
    )
  $sql$),
  'Outreach campaign activation time is required for paused status',
  'direct outreach_campaigns insert cannot mint paused status with explicit null activated_at'
);

insert into public.outreach_campaigns (
  id, name, sender_name, sender_email, reply_to, company_postal_address,
  audience_description, value_proposition, status, approved_at, activated_at
) values (
  'd1000000-0000-4000-8000-000000000007',
  'Outreach Paused Activated-At Evidence Pause Update',
  'Mise Ops',
  'ops-paused-activated-at-pause-update@mise.test',
  'ops-paused-activated-at-pause-update@mise.test',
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
    where id = 'd1000000-0000-4000-8000-000000000007'
      and status = 'active'
      and activated_at is not null
  $sql$),
  null,
  'pause UPDATE that retains activated_at remains allowed (INSERT-only tip)'
);

insert into public.outreach_campaigns (
  id, name, sender_name, sender_email, reply_to, company_postal_address,
  audience_description, value_proposition, status
) values (
  'd1000000-0000-4000-8000-000000000008',
  'Outreach Paused Activated-At Evidence Update Escape',
  'Mise Ops',
  'ops-paused-activated-at-update-escape@mise.test',
  'ops-paused-activated-at-update-escape@mise.test',
  '100 Kitchen Lane, Austin, TX 78701',
  'Independent restaurants that need inventory ops',
  'Calm operating intelligence for independent restaurants',
  'draft'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_campaigns
    set status = 'paused',
      approved_at = now(),
      updated_at = now()
    where id = 'd1000000-0000-4000-8000-000000000008'
      and status = 'draft'
      and activated_at is null
  $sql$),
  null,
  'pause UPDATE without activated_at remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
