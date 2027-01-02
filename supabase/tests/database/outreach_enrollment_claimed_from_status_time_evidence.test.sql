create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_enrollment_claimed_from_status_time_evidence.test.sql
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
  'enforce_outreach_enrollment_claimed_from_status_time_evidence',
  'outreach enrollment claimed_from_status time evidence guard exists'
);

-- Parent campaign + lead fixtures for enrollment FK targets.
insert into public.outreach_campaigns (
  id, name, sender_name, sender_email, reply_to, company_postal_address,
  audience_description, value_proposition, status
) values (
  'e4000000-0000-4000-8000-000000000001',
  'Enrollment Claimed-From Status Time Evidence Campaign',
  'Mise Ops',
  'ops-enrollment-claimed-from-status-time@mise.test',
  'ops-enrollment-claimed-from-status-time@mise.test',
  '100 Kitchen Lane, Austin, TX 78701',
  'Independent restaurants that need inventory ops',
  'Calm operating intelligence for independent restaurants',
  'draft'
);

insert into public.outreach_leads (
  id, business_name, email, source_url, contact_basis, status
) values
  (
    'e4000000-0000-4000-8000-000000000101',
    'Enrollment Claimed-From Status Time Null Queued Cafe',
    'enrollment-claimed-from-status-time-null-queued@mise.test',
    'https://example.com/enrollment-claimed-from-status-time-null-queued',
    'public_business_contact',
    'new'
  ),
  (
    'e4000000-0000-4000-8000-000000000102',
    'Enrollment Claimed-From Status Time Null Processing Cafe',
    'enrollment-claimed-from-status-time-null-processing@mise.test',
    'https://example.com/enrollment-claimed-from-status-time-null-processing',
    'public_business_contact',
    'new'
  ),
  (
    'e4000000-0000-4000-8000-000000000103',
    'Enrollment Claimed-From Status Time Ok Cafe',
    'enrollment-claimed-from-status-time-ok@mise.test',
    'https://example.com/enrollment-claimed-from-status-time-ok',
    'public_business_contact',
    'new'
  ),
  (
    'e4000000-0000-4000-8000-000000000104',
    'Enrollment Claimed-From Status Time Queued Cafe',
    'enrollment-claimed-from-status-time-queued@mise.test',
    'https://example.com/enrollment-claimed-from-status-time-queued',
    'public_business_contact',
    'new'
  ),
  (
    'e4000000-0000-4000-8000-000000000105',
    'Enrollment Claimed-From Status Time Contacted Escape Cafe',
    'enrollment-claimed-from-status-time-contacted-escape@mise.test',
    'https://example.com/enrollment-claimed-from-status-time-contacted-escape',
    'public_business_contact',
    'new'
  ),
  (
    'e4000000-0000-4000-8000-000000000106',
    'Enrollment Claimed-From Status Time Ready Cafe',
    'enrollment-claimed-from-status-time-ready@mise.test',
    'https://example.com/enrollment-claimed-from-status-time-ready',
    'public_business_contact',
    'new'
  ),
  (
    'e4000000-0000-4000-8000-000000000107',
    'Enrollment Claimed-From Status Time Update Cafe',
    'enrollment-claimed-from-status-time-update@mise.test',
    'https://example.com/enrollment-claimed-from-status-time-update',
    'public_business_contact',
    'new'
  ),
  (
    'e4000000-0000-4000-8000-000000000108',
    'Enrollment Claimed-From Status Time Update Pair Cafe',
    'enrollment-claimed-from-status-time-update-pair@mise.test',
    'https://example.com/enrollment-claimed-from-status-time-update-pair',
    'public_business_contact',
    'new'
  );

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, claimed_from_status
    ) values (
      'e4000000-0000-4000-8000-000000000201',
      'e4000000-0000-4000-8000-000000000001',
      'e4000000-0000-4000-8000-000000000101',
      'queued',
      'ready'
    )
  $sql$),
  'Outreach enrollment claim time is required',
  'direct outreach_enrollments insert cannot mint claimed_from_status on queued without claimed_at'
);

-- Soft-seq: stamp approved_at (tip #1789 / alone-OK #1671) on processing
-- null-claimed_at reject so sibling processing approved_at tip does not fire
-- first with a different error. Exception message matches tip #1790 /
-- alone-OK #1672 for soft-merge safety on the overlapping
-- processing+claimed_from_status+null-claimed_at path. Tip #1791 /
-- alone-OK #1673 does not fire (claimed_from_status is set).
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, claimed_from_status, approved_at
    ) values (
      'e4000000-0000-4000-8000-000000000202',
      'e4000000-0000-4000-8000-000000000001',
      'e4000000-0000-4000-8000-000000000102',
      'processing',
      'ready',
      now()
    )
  $sql$),
  'Outreach enrollment claim time is required',
  'direct outreach_enrollments insert cannot mint claimed_from_status on processing without claimed_at'
);

-- Soft-seq: stamp approved_at on processing success for coexistence with tip
-- #1789 / alone-OK #1671. Both claim fields stamped for coexistence with tip
-- #1790 / #1791 / alone-OK #1672/#1673 and companion #1360.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, claimed_at, claimed_from_status, approved_at
    ) values (
      'e4000000-0000-4000-8000-000000000203',
      'e4000000-0000-4000-8000-000000000001',
      'e4000000-0000-4000-8000-000000000103',
      'processing',
      now(),
      'ready',
      now()
    )
  $sql$),
  null,
  'direct outreach_enrollments insert with claimed_at remains allowed when claimed_from_status is set'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status
    ) values (
      'e4000000-0000-4000-8000-000000000204',
      'e4000000-0000-4000-8000-000000000001',
      'e4000000-0000-4000-8000-000000000104',
      'queued'
    )
  $sql$),
  null,
  'direct outreach_enrollments insert can open queued without claim source'
);

-- Soft-seq tip-boundary escape: this tip does not require claimed_from_status
-- when the column is absent. Soft contested with tip #1791 / alone-OK #1673 —
-- the Alone-OK processing-without-source escape cannot succeed under tip, so
-- observe the INSERT-only claimed_from_status⇒time boundary on contacted
-- instead. Stamp approved_at + last_sent_at for tip #1786 / #1787 /
-- alone-OK #1668 / #1669 coexistence.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, approved_at, last_sent_at
    ) values (
      'e4000000-0000-4000-8000-000000000205',
      'e4000000-0000-4000-8000-000000000001',
      'e4000000-0000-4000-8000-000000000105',
      'contacted',
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_enrollments insert can mint contacted without claimed_from_status under this tip'
);

-- Soft-seq: stamp approved_at on ready null-claimed_at reject for tip #1786 /
-- alone-OK #1668 coexistence so sibling ready approved_at tip does not fire first.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, claimed_from_status, approved_at
    ) values (
      'e4000000-0000-4000-8000-000000000206',
      'e4000000-0000-4000-8000-000000000001',
      'e4000000-0000-4000-8000-000000000106',
      'ready',
      'queued',
      now()
    )
  $sql$),
  'Outreach enrollment claim time is required',
  'direct outreach_enrollments insert cannot mint claimed_from_status on ready without claimed_at'
);

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values (
  'e4000000-0000-4000-8000-000000000207',
  'e4000000-0000-4000-8000-000000000001',
  'e4000000-0000-4000-8000-000000000107',
  'queued'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_enrollments
    set claimed_from_status = 'queued',
      updated_at = now()
    where id = 'e4000000-0000-4000-8000-000000000207'
      and status = 'queued'
      and claimed_from_status is null
  $sql$),
  null,
  'claim UPDATE without claimed_at remains allowed (INSERT-only tip)'
);

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values (
  'e4000000-0000-4000-8000-000000000208',
  'e4000000-0000-4000-8000-000000000001',
  'e4000000-0000-4000-8000-000000000108',
  'queued'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_enrollments
    set status = 'processing',
      claimed_at = now(),
      claimed_from_status = 'queued',
      updated_at = now()
    where id = 'e4000000-0000-4000-8000-000000000208'
      and status = 'queued'
  $sql$),
  null,
  'claim UPDATE with claimed_at and claimed_from_status remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
