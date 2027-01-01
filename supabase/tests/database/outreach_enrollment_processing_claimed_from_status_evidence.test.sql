create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_enrollment_processing_claimed_from_status_evidence.test.sql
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
  'enforce_outreach_enrollment_processing_claimed_from_status_evidence',
  'outreach enrollment processing claimed_from_status evidence guard exists'
);

-- Parent campaign + lead fixtures for enrollment FK targets.
insert into public.outreach_campaigns (
  id, name, sender_name, sender_email, reply_to, company_postal_address,
  audience_description, value_proposition, status
) values (
  'e2100000-0000-4000-8000-000000000001',
  'Outreach Enrollment Processing Claimed-From-Status Evidence Campaign',
  'Mise Ops',
  'ops-enrollment-processing-claimed-from@mise.test',
  'ops-enrollment-processing-claimed-from@mise.test',
  '100 Kitchen Lane, Austin, TX 78701',
  'Independent restaurants that need inventory ops',
  'Calm operating intelligence for independent restaurants',
  'draft'
);

insert into public.outreach_leads (
  id, business_name, email, source_url, contact_basis, status
) values
  (
    'e2100000-0000-4000-8000-000000000101',
    'Enrollment Processing Claimed-From Null Cafe',
    'enrollment-processing-claimed-from-null@mise.test',
    'https://example.com/enrollment-processing-claimed-from-null',
    'public_business_contact',
    'new'
  ),
  (
    'e2100000-0000-4000-8000-000000000102',
    'Enrollment Processing Claimed-From Ok Cafe',
    'enrollment-processing-claimed-from-ok@mise.test',
    'https://example.com/enrollment-processing-claimed-from-ok',
    'public_business_contact',
    'new'
  ),
  (
    'e2100000-0000-4000-8000-000000000103',
    'Enrollment Processing Claimed-From Queued Cafe',
    'enrollment-processing-claimed-from-queued@mise.test',
    'https://example.com/enrollment-processing-claimed-from-queued',
    'public_business_contact',
    'new'
  ),
  (
    'e2100000-0000-4000-8000-000000000104',
    'Enrollment Processing Claimed-From Contacted Cafe',
    'enrollment-processing-claimed-from-contacted@mise.test',
    'https://example.com/enrollment-processing-claimed-from-contacted',
    'public_business_contact',
    'new'
  ),
  (
    'e2100000-0000-4000-8000-000000000105',
    'Enrollment Processing Claimed-From Ready Cafe',
    'enrollment-processing-claimed-from-ready@mise.test',
    'https://example.com/enrollment-processing-claimed-from-ready',
    'public_business_contact',
    'new'
  ),
  (
    'e2100000-0000-4000-8000-000000000106',
    'Enrollment Processing Claimed-From Update Ok Cafe',
    'enrollment-processing-claimed-from-update-ok@mise.test',
    'https://example.com/enrollment-processing-claimed-from-update-ok',
    'public_business_contact',
    'new'
  ),
  (
    'e2100000-0000-4000-8000-000000000107',
    'Enrollment Processing Claimed-From Update Null Cafe',
    'enrollment-processing-claimed-from-update-null@mise.test',
    'https://example.com/enrollment-processing-claimed-from-update-null',
    'public_business_contact',
    'new'
  ),
  (
    'e2100000-0000-4000-8000-000000000108',
    'Enrollment Processing Claimed-From Explicit Null Cafe',
    'enrollment-processing-claimed-from-explicit-null@mise.test',
    'https://example.com/enrollment-processing-claimed-from-explicit-null',
    'public_business_contact',
    'new'
  );

-- Soft-seq: stamp claimed_at (tip #1790 / alone-OK #1672) and approved_at
-- (tip #1789 / alone-OK #1671) on processing null-reject so sibling tips do
-- not fire first with a different error.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, claimed_at, approved_at
    ) values (
      'e2100000-0000-4000-8000-000000000201',
      'e2100000-0000-4000-8000-000000000001',
      'e2100000-0000-4000-8000-000000000101',
      'processing',
      now(),
      now()
    )
  $sql$),
  'Outreach enrollment claim source is required',
  'direct outreach_enrollments insert cannot mint processing status without claimed_from_status'
);

-- Soft-seq: stamp claimed_at and approved_at on processing success for
-- coexistence with tip #1790 / alone-OK #1672 and tip #1789 / alone-OK #1671.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, claimed_at, claimed_from_status, approved_at
    ) values (
      'e2100000-0000-4000-8000-000000000202',
      'e2100000-0000-4000-8000-000000000001',
      'e2100000-0000-4000-8000-000000000102',
      'processing',
      now(),
      'ready',
      now()
    )
  $sql$),
  null,
  'direct outreach_enrollments insert with claimed_from_status remains allowed for processing status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status
    ) values (
      'e2100000-0000-4000-8000-000000000203',
      'e2100000-0000-4000-8000-000000000001',
      'e2100000-0000-4000-8000-000000000103',
      'queued'
    )
  $sql$),
  null,
  'direct outreach_enrollments insert can open queued without claim source'
);

-- Soft-seq: stamp approved_at and last_sent_at on sibling contacted fixture
-- for tip #1786 / #1787 / alone-OK #1668 / #1669 coexistence.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, approved_at, last_sent_at
    ) values (
      'e2100000-0000-4000-8000-000000000204',
      'e2100000-0000-4000-8000-000000000001',
      'e2100000-0000-4000-8000-000000000104',
      'contacted',
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_enrollments insert can mint contacted without claimed_from_status under this tip'
);

-- Soft-seq: stamp approved_at on sibling ready fixture for tip #1786 /
-- alone-OK #1668 coexistence.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, approved_at
    ) values (
      'e2100000-0000-4000-8000-000000000205',
      'e2100000-0000-4000-8000-000000000001',
      'e2100000-0000-4000-8000-000000000105',
      'ready',
      now()
    )
  $sql$),
  null,
  'direct outreach_enrollments insert can mint ready without claimed_from_status'
);

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values (
  'e2100000-0000-4000-8000-000000000206',
  'e2100000-0000-4000-8000-000000000001',
  'e2100000-0000-4000-8000-000000000106',
  'queued'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_enrollments
    set status = 'processing',
      claimed_at = now(),
      claimed_from_status = 'queued',
      updated_at = now()
    where id = 'e2100000-0000-4000-8000-000000000206'
      and status = 'queued'
  $sql$),
  null,
  'claim UPDATE with claimed_from_status remains allowed (INSERT-only tip)'
);

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values (
  'e2100000-0000-4000-8000-000000000207',
  'e2100000-0000-4000-8000-000000000001',
  'e2100000-0000-4000-8000-000000000107',
  'queued'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_enrollments
    set status = 'processing',
      claimed_at = now(),
      updated_at = now()
    where id = 'e2100000-0000-4000-8000-000000000207'
      and status = 'queued'
      and claimed_from_status is null
  $sql$),
  null,
  'claim UPDATE without claimed_from_status remains allowed (INSERT-only tip)'
);

-- Soft-seq: stamp claimed_at and approved_at on explicit-null
-- claimed_from_status reject for tip #1790 / alone-OK #1672 and tip #1789 /
-- alone-OK #1671 coexistence.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, claimed_at, claimed_from_status, approved_at
    ) values (
      'e2100000-0000-4000-8000-000000000208',
      'e2100000-0000-4000-8000-000000000001',
      'e2100000-0000-4000-8000-000000000108',
      'processing',
      now(),
      null,
      now()
    )
  $sql$),
  'Outreach enrollment claim source is required',
  'direct outreach_enrollments insert cannot mint processing status with explicit null claimed_from_status'
);

select * from finish();
rollback;
