create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_enrollment_completed_last_sent_at_evidence.test.sql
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
  'enforce_outreach_enrollment_completed_last_sent_at_evidence',
  'outreach enrollment completed last_sent_at evidence guard exists'
);

-- Parent campaign + lead fixtures for enrollment FK targets.
insert into public.outreach_campaigns (
  id, name, sender_name, sender_email, reply_to, company_postal_address,
  audience_description, value_proposition, status
) values (
  'e1000000-0000-4000-8000-000000000001',
  'Outreach Enrollment Completed Last-Sent-At Evidence Campaign',
  'Mise Ops',
  'ops-enrollment-completed-last-sent@mise.test',
  'ops-enrollment-completed-last-sent@mise.test',
  '100 Kitchen Lane, Austin, TX 78701',
  'Independent restaurants that need inventory ops',
  'Calm operating intelligence for independent restaurants',
  'draft'
);

insert into public.outreach_leads (
  id, business_name, email, source_url, contact_basis, status
) values
  (
    'e1000000-0000-4000-8000-000000000101',
    'Enrollment Completed Last-Sent Null Cafe',
    'enrollment-completed-last-sent-null@mise.test',
    'https://example.com/enrollment-completed-last-sent-null',
    'public_business_contact',
    'new'
  ),
  (
    'e1000000-0000-4000-8000-000000000102',
    'Enrollment Completed Last-Sent Ok Cafe',
    'enrollment-completed-last-sent-ok@mise.test',
    'https://example.com/enrollment-completed-last-sent-ok',
    'public_business_contact',
    'new'
  ),
  (
    'e1000000-0000-4000-8000-000000000103',
    'Enrollment Completed Last-Sent Queued Cafe',
    'enrollment-completed-last-sent-queued@mise.test',
    'https://example.com/enrollment-completed-last-sent-queued',
    'public_business_contact',
    'new'
  ),
  (
    'e1000000-0000-4000-8000-000000000104',
    'Enrollment Completed Last-Sent Contacted Cafe',
    'enrollment-completed-last-sent-contacted@mise.test',
    'https://example.com/enrollment-completed-last-sent-contacted',
    'public_business_contact',
    'new'
  ),
  (
    'e1000000-0000-4000-8000-000000000105',
    'Enrollment Completed Last-Sent Ready Cafe',
    'enrollment-completed-last-sent-ready@mise.test',
    'https://example.com/enrollment-completed-last-sent-ready',
    'public_business_contact',
    'new'
  ),
  (
    'e1000000-0000-4000-8000-000000000106',
    'Enrollment Completed Last-Sent Update Ok Cafe',
    'enrollment-completed-last-sent-update-ok@mise.test',
    'https://example.com/enrollment-completed-last-sent-update-ok',
    'public_business_contact',
    'new'
  ),
  (
    'e1000000-0000-4000-8000-000000000107',
    'Enrollment Completed Last-Sent Update Null Cafe',
    'enrollment-completed-last-sent-update-null@mise.test',
    'https://example.com/enrollment-completed-last-sent-update-null',
    'public_business_contact',
    'new'
  ),
  (
    'e1000000-0000-4000-8000-000000000108',
    'Enrollment Completed Last-Sent Explicit Null Cafe',
    'enrollment-completed-last-sent-explicit-null@mise.test',
    'https://example.com/enrollment-completed-last-sent-explicit-null',
    'public_business_contact',
    'new'
  );

-- Soft-seq: stamp approved_at on completed null-reject so #1668 does not
-- fire first with a different error.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, approved_at
    ) values (
      'e1000000-0000-4000-8000-000000000201',
      'e1000000-0000-4000-8000-000000000001',
      'e1000000-0000-4000-8000-000000000101',
      'completed',
      now()
    )
  $sql$),
  'Outreach enrollment send time is required',
  'direct outreach_enrollments insert cannot mint completed status without last_sent_at'
);

-- Soft-seq: stamp approved_at on completed success for coexistence with #1668.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, last_sent_at, approved_at
    ) values (
      'e1000000-0000-4000-8000-000000000202',
      'e1000000-0000-4000-8000-000000000001',
      'e1000000-0000-4000-8000-000000000102',
      'completed',
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_enrollments insert with last_sent_at remains allowed for completed status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status
    ) values (
      'e1000000-0000-4000-8000-000000000203',
      'e1000000-0000-4000-8000-000000000001',
      'e1000000-0000-4000-8000-000000000103',
      'queued'
    )
  $sql$),
  null,
  'direct outreach_enrollments insert can open queued without send time'
);

-- Soft-seq: stamp approved_at and last_sent_at on sibling contacted fixture
-- for tip #1786 / alone-OK #1668 and tip #1787 / alone-OK #1669 coexistence.
-- Contacted-without-last_sent_at is tip #1787's boundary; this tip leaves
-- contacted alone once soft contested stamps are present.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, approved_at, last_sent_at
    ) values (
      'e1000000-0000-4000-8000-000000000204',
      'e1000000-0000-4000-8000-000000000001',
      'e1000000-0000-4000-8000-000000000104',
      'contacted',
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_enrollments insert can mint contacted with soft-seq send and approval stamps'
);

-- Soft-seq: stamp approved_at on sibling ready fixture for #1668 coexistence.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, approved_at
    ) values (
      'e1000000-0000-4000-8000-000000000205',
      'e1000000-0000-4000-8000-000000000001',
      'e1000000-0000-4000-8000-000000000105',
      'ready',
      now()
    )
  $sql$),
  null,
  'direct outreach_enrollments insert can mint ready without last_sent_at'
);

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values (
  'e1000000-0000-4000-8000-000000000206',
  'e1000000-0000-4000-8000-000000000001',
  'e1000000-0000-4000-8000-000000000106',
  'queued'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_enrollments
    set status = 'completed',
      last_sent_at = now(),
      updated_at = now()
    where id = 'e1000000-0000-4000-8000-000000000206'
      and status = 'queued'
  $sql$),
  null,
  'send UPDATE with last_sent_at remains allowed (INSERT-only tip)'
);

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values (
  'e1000000-0000-4000-8000-000000000207',
  'e1000000-0000-4000-8000-000000000001',
  'e1000000-0000-4000-8000-000000000107',
  'queued'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_enrollments
    set status = 'completed',
      updated_at = now()
    where id = 'e1000000-0000-4000-8000-000000000207'
      and status = 'queued'
      and last_sent_at is null
  $sql$),
  null,
  'send UPDATE without last_sent_at remains allowed (INSERT-only tip)'
);

-- Soft-seq: stamp approved_at on explicit-null last_sent_at reject for #1668.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, last_sent_at, approved_at
    ) values (
      'e1000000-0000-4000-8000-000000000208',
      'e1000000-0000-4000-8000-000000000001',
      'e1000000-0000-4000-8000-000000000108',
      'completed',
      null,
      now()
    )
  $sql$),
  'Outreach enrollment send time is required',
  'direct outreach_enrollments insert cannot mint completed status with explicit null last_sent_at'
);

select * from finish();
rollback;
