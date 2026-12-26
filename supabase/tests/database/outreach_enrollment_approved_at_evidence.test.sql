create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_enrollment_approved_at_evidence.test.sql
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
  'enforce_outreach_enrollment_approved_at_evidence',
  'outreach enrollment approved_at evidence guard exists'
);

-- Parent campaign + lead fixtures for enrollment FK targets.
insert into public.outreach_campaigns (
  id, name, sender_name, sender_email, reply_to, company_postal_address,
  audience_description, value_proposition, status
) values (
  'e2200000-0000-4000-8000-000000000001',
  'Outreach Enrollment Approved-At Evidence Campaign',
  'Mise Ops',
  'ops-enrollment-approved-at@mise.test',
  'ops-enrollment-approved-at@mise.test',
  '100 Kitchen Lane, Austin, TX 78701',
  'Independent restaurants that need inventory ops',
  'Calm operating intelligence for independent restaurants',
  'draft'
);

insert into public.outreach_leads (
  id, business_name, email, source_url, contact_basis, status
) values
  (
    'e2200000-0000-4000-8000-000000000101',
    'Enrollment Approved-At Ready Null Cafe',
    'enrollment-approved-at-ready-null@mise.test',
    'https://example.com/enrollment-approved-at-ready-null',
    'public_business_contact',
    'new'
  ),
  (
    'e2200000-0000-4000-8000-000000000102',
    'Enrollment Approved-At Contacted Null Cafe',
    'enrollment-approved-at-contacted-null@mise.test',
    'https://example.com/enrollment-approved-at-contacted-null',
    'public_business_contact',
    'new'
  ),
  (
    'e2200000-0000-4000-8000-000000000103',
    'Enrollment Approved-At Completed Null Cafe',
    'enrollment-approved-at-completed-null@mise.test',
    'https://example.com/enrollment-approved-at-completed-null',
    'public_business_contact',
    'new'
  ),
  (
    'e2200000-0000-4000-8000-000000000104',
    'Enrollment Approved-At Ready Ok Cafe',
    'enrollment-approved-at-ready-ok@mise.test',
    'https://example.com/enrollment-approved-at-ready-ok',
    'public_business_contact',
    'new'
  ),
  (
    'e2200000-0000-4000-8000-000000000105',
    'Enrollment Approved-At Queued Cafe',
    'enrollment-approved-at-queued@mise.test',
    'https://example.com/enrollment-approved-at-queued',
    'public_business_contact',
    'new'
  ),
  (
    'e2200000-0000-4000-8000-000000000106',
    'Enrollment Approved-At Update Ok Cafe',
    'enrollment-approved-at-update-ok@mise.test',
    'https://example.com/enrollment-approved-at-update-ok',
    'public_business_contact',
    'new'
  ),
  (
    'e2200000-0000-4000-8000-000000000107',
    'Enrollment Approved-At Update Null Cafe',
    'enrollment-approved-at-update-null@mise.test',
    'https://example.com/enrollment-approved-at-update-null',
    'public_business_contact',
    'new'
  ),
  (
    'e2200000-0000-4000-8000-000000000108',
    'Enrollment Approved-At Explicit Null Cafe',
    'enrollment-approved-at-explicit-null@mise.test',
    'https://example.com/enrollment-approved-at-explicit-null',
    'public_business_contact',
    'new'
  );

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status
    ) values (
      'e2200000-0000-4000-8000-000000000201',
      'e2200000-0000-4000-8000-000000000001',
      'e2200000-0000-4000-8000-000000000101',
      'ready'
    )
  $sql$),
  'Outreach enrollment approval time is required',
  'direct outreach_enrollments insert cannot mint ready status without approved_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, last_sent_at
    ) values (
      'e2200000-0000-4000-8000-000000000202',
      'e2200000-0000-4000-8000-000000000001',
      'e2200000-0000-4000-8000-000000000102',
      'contacted',
      now()
    )
  $sql$),
  'Outreach enrollment approval time is required',
  'direct outreach_enrollments insert cannot mint contacted status without approved_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, last_sent_at
    ) values (
      'e2200000-0000-4000-8000-000000000203',
      'e2200000-0000-4000-8000-000000000001',
      'e2200000-0000-4000-8000-000000000103',
      'completed',
      now()
    )
  $sql$),
  'Outreach enrollment approval time is required',
  'direct outreach_enrollments insert cannot mint completed status without approved_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, approved_at
    ) values (
      'e2200000-0000-4000-8000-000000000204',
      'e2200000-0000-4000-8000-000000000001',
      'e2200000-0000-4000-8000-000000000104',
      'ready',
      now()
    )
  $sql$),
  null,
  'direct outreach_enrollments insert with approved_at remains allowed for ready status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status
    ) values (
      'e2200000-0000-4000-8000-000000000205',
      'e2200000-0000-4000-8000-000000000001',
      'e2200000-0000-4000-8000-000000000105',
      'queued'
    )
  $sql$),
  null,
  'direct outreach_enrollments insert can open queued without approval time'
);

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status, approved_at
) values (
  'e2200000-0000-4000-8000-000000000206',
  'e2200000-0000-4000-8000-000000000001',
  'e2200000-0000-4000-8000-000000000106',
  'queued',
  now()
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_enrollments
    set status = 'ready',
      updated_at = now()
    where id = 'e2200000-0000-4000-8000-000000000206'
      and status = 'queued'
  $sql$),
  null,
  'approval/send UPDATE with prior approved_at remains allowed (INSERT-only tip)'
);

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values (
  'e2200000-0000-4000-8000-000000000207',
  'e2200000-0000-4000-8000-000000000001',
  'e2200000-0000-4000-8000-000000000107',
  'queued'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_enrollments
    set status = 'ready',
      updated_at = now()
    where id = 'e2200000-0000-4000-8000-000000000207'
      and status = 'queued'
      and approved_at is null
  $sql$),
  null,
  'approval/send UPDATE without approved_at remains allowed (INSERT-only tip)'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, approved_at
    ) values (
      'e2200000-0000-4000-8000-000000000208',
      'e2200000-0000-4000-8000-000000000001',
      'e2200000-0000-4000-8000-000000000108',
      'ready',
      null
    )
  $sql$),
  'Outreach enrollment approval time is required',
  'direct outreach_enrollments insert cannot mint ready status with explicit null approved_at'
);

select * from finish();
rollback;
