create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_enrollment_processing_approved_at_evidence.test.sql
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
  'enforce_outreach_enrollment_processing_approved_at_evidence',
  'outreach enrollment processing approved_at evidence guard exists'
);

-- Parent campaign + lead fixtures for enrollment FK targets.
insert into public.outreach_campaigns (
  id, name, sender_name, sender_email, reply_to, company_postal_address,
  audience_description, value_proposition, status
) values (
  'e2300000-0000-4000-8000-000000000001',
  'Outreach Enrollment Processing Approved-At Evidence Campaign',
  'Mise Ops',
  'ops-enrollment-processing-approved-at@mise.test',
  'ops-enrollment-processing-approved-at@mise.test',
  '100 Kitchen Lane, Austin, TX 78701',
  'Independent restaurants that need inventory ops',
  'Calm operating intelligence for independent restaurants',
  'draft'
);

insert into public.outreach_leads (
  id, business_name, email, source_url, contact_basis, status
) values
  (
    'e2300000-0000-4000-8000-000000000101',
    'Enrollment Processing Approved-At Null Cafe',
    'enrollment-processing-approved-at-null@mise.test',
    'https://example.com/enrollment-processing-approved-at-null',
    'public_business_contact',
    'new'
  ),
  (
    'e2300000-0000-4000-8000-000000000102',
    'Enrollment Processing Approved-At Ok Cafe',
    'enrollment-processing-approved-at-ok@mise.test',
    'https://example.com/enrollment-processing-approved-at-ok',
    'public_business_contact',
    'new'
  ),
  (
    'e2300000-0000-4000-8000-000000000103',
    'Enrollment Processing Approved-At Queued Cafe',
    'enrollment-processing-approved-at-queued@mise.test',
    'https://example.com/enrollment-processing-approved-at-queued',
    'public_business_contact',
    'new'
  ),
  (
    'e2300000-0000-4000-8000-000000000104',
    'Enrollment Processing Approved-At Ready Cafe',
    'enrollment-processing-approved-at-ready@mise.test',
    'https://example.com/enrollment-processing-approved-at-ready',
    'public_business_contact',
    'new'
  ),
  (
    'e2300000-0000-4000-8000-000000000105',
    'Enrollment Processing Approved-At Awaiting Cafe',
    'enrollment-processing-approved-at-awaiting@mise.test',
    'https://example.com/enrollment-processing-approved-at-awaiting',
    'public_business_contact',
    'new'
  ),
  (
    'e2300000-0000-4000-8000-000000000106',
    'Enrollment Processing Approved-At Update Ok Cafe',
    'enrollment-processing-approved-at-update-ok@mise.test',
    'https://example.com/enrollment-processing-approved-at-update-ok',
    'public_business_contact',
    'new'
  ),
  (
    'e2300000-0000-4000-8000-000000000107',
    'Enrollment Processing Approved-At Update Null Cafe',
    'enrollment-processing-approved-at-update-null@mise.test',
    'https://example.com/enrollment-processing-approved-at-update-null',
    'public_business_contact',
    'new'
  ),
  (
    'e2300000-0000-4000-8000-000000000108',
    'Enrollment Processing Approved-At Explicit Null Cafe',
    'enrollment-processing-approved-at-explicit-null@mise.test',
    'https://example.com/enrollment-processing-approved-at-explicit-null',
    'public_business_contact',
    'new'
  );

-- Soft-seq: stamp claimed_at / claimed_from_status on processing null-reject
-- so #1672 / #1673 do not fire first with a different error.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, claimed_at, claimed_from_status
    ) values (
      'e2300000-0000-4000-8000-000000000201',
      'e2300000-0000-4000-8000-000000000001',
      'e2300000-0000-4000-8000-000000000101',
      'processing',
      now(),
      'ready'
    )
  $sql$),
  'Outreach enrollment processing approval time is required',
  'direct outreach_enrollments insert cannot mint processing status without approved_at'
);

-- Soft-seq: stamp claimed_at / claimed_from_status on processing success for
-- coexistence with #1672 / #1673.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, approved_at, claimed_at, claimed_from_status
    ) values (
      'e2300000-0000-4000-8000-000000000202',
      'e2300000-0000-4000-8000-000000000001',
      'e2300000-0000-4000-8000-000000000102',
      'processing',
      now(),
      now(),
      'ready'
    )
  $sql$),
  null,
  'direct outreach_enrollments insert with approved_at remains allowed for processing status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status
    ) values (
      'e2300000-0000-4000-8000-000000000203',
      'e2300000-0000-4000-8000-000000000001',
      'e2300000-0000-4000-8000-000000000103',
      'queued'
    )
  $sql$),
  null,
  'direct outreach_enrollments insert can open queued without approval time'
);

-- Soft-seq: stamp approved_at on sibling ready fixture for tip #1786 /
-- alone-OK #1668 coexistence.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, approved_at
    ) values (
      'e2300000-0000-4000-8000-000000000204',
      'e2300000-0000-4000-8000-000000000001',
      'e2300000-0000-4000-8000-000000000104',
      'ready',
      now()
    )
  $sql$),
  null,
  'direct outreach_enrollments insert can mint ready under this tip'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status
    ) values (
      'e2300000-0000-4000-8000-000000000205',
      'e2300000-0000-4000-8000-000000000001',
      'e2300000-0000-4000-8000-000000000105',
      'awaiting_review'
    )
  $sql$),
  null,
  'direct outreach_enrollments insert can mint awaiting_review without approved_at'
);

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status, approved_at
) values (
  'e2300000-0000-4000-8000-000000000206',
  'e2300000-0000-4000-8000-000000000001',
  'e2300000-0000-4000-8000-000000000106',
  'queued',
  now()
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_enrollments
    set status = 'processing',
      claimed_at = now(),
      claimed_from_status = 'queued',
      updated_at = now()
    where id = 'e2300000-0000-4000-8000-000000000206'
      and status = 'queued'
  $sql$),
  null,
  'claim UPDATE with prior approved_at remains allowed (INSERT-only tip)'
);

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values (
  'e2300000-0000-4000-8000-000000000207',
  'e2300000-0000-4000-8000-000000000001',
  'e2300000-0000-4000-8000-000000000107',
  'queued'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_enrollments
    set status = 'processing',
      claimed_at = now(),
      claimed_from_status = 'queued',
      updated_at = now()
    where id = 'e2300000-0000-4000-8000-000000000207'
      and status = 'queued'
      and approved_at is null
  $sql$),
  null,
  'claim UPDATE without approved_at remains allowed (INSERT-only tip)'
);

-- Soft-seq: stamp claimed_at / claimed_from_status on explicit-null approved_at
-- reject for #1672 / #1673 coexistence.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, approved_at, claimed_at, claimed_from_status
    ) values (
      'e2300000-0000-4000-8000-000000000208',
      'e2300000-0000-4000-8000-000000000001',
      'e2300000-0000-4000-8000-000000000108',
      'processing',
      null,
      now(),
      'ready'
    )
  $sql$),
  'Outreach enrollment processing approval time is required',
  'direct outreach_enrollments insert cannot mint processing status with explicit null approved_at'
);

select * from finish();
rollback;
