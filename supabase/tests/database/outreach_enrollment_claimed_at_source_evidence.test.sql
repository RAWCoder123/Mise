create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_enrollment_claimed_at_source_evidence.test.sql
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
  'enforce_outreach_enrollment_claimed_at_source_evidence',
  'outreach enrollment claimed_at source evidence guard exists'
);

-- Parent campaign + lead fixtures for enrollment FK targets.
insert into public.outreach_campaigns (
  id, name, sender_name, sender_email, reply_to, company_postal_address,
  audience_description, value_proposition, status
) values (
  'e3000000-0000-4000-8000-000000000001',
  'Enrollment Claimed-At Source Evidence Campaign',
  'Mise Ops',
  'ops-enrollment-claimed-at-source@mise.test',
  'ops-enrollment-claimed-at-source@mise.test',
  '100 Kitchen Lane, Austin, TX 78701',
  'Independent restaurants that need inventory ops',
  'Calm operating intelligence for independent restaurants',
  'draft'
);

insert into public.outreach_leads (
  id, business_name, email, source_url, contact_basis, status
) values
  (
    'e3000000-0000-4000-8000-000000000101',
    'Enrollment Claimed-At Source Null Queued Cafe',
    'enrollment-claimed-at-source-null-queued@mise.test',
    'https://example.com/enrollment-claimed-at-source-null-queued',
    'public_business_contact',
    'new'
  ),
  (
    'e3000000-0000-4000-8000-000000000102',
    'Enrollment Claimed-At Source Null Processing Cafe',
    'enrollment-claimed-at-source-null-processing@mise.test',
    'https://example.com/enrollment-claimed-at-source-null-processing',
    'public_business_contact',
    'new'
  ),
  (
    'e3000000-0000-4000-8000-000000000103',
    'Enrollment Claimed-At Source Ok Cafe',
    'enrollment-claimed-at-source-ok@mise.test',
    'https://example.com/enrollment-claimed-at-source-ok',
    'public_business_contact',
    'new'
  ),
  (
    'e3000000-0000-4000-8000-000000000104',
    'Enrollment Claimed-At Source Queued Cafe',
    'enrollment-claimed-at-source-queued@mise.test',
    'https://example.com/enrollment-claimed-at-source-queued',
    'public_business_contact',
    'new'
  ),
  (
    'e3000000-0000-4000-8000-000000000105',
    'Enrollment Claimed-At Source Contacted Escape Cafe',
    'enrollment-claimed-at-source-contacted-escape@mise.test',
    'https://example.com/enrollment-claimed-at-source-contacted-escape',
    'public_business_contact',
    'new'
  ),
  (
    'e3000000-0000-4000-8000-000000000106',
    'Enrollment Claimed-At Source Ready Cafe',
    'enrollment-claimed-at-source-ready@mise.test',
    'https://example.com/enrollment-claimed-at-source-ready',
    'public_business_contact',
    'new'
  ),
  (
    'e3000000-0000-4000-8000-000000000107',
    'Enrollment Claimed-At Source Update Cafe',
    'enrollment-claimed-at-source-update@mise.test',
    'https://example.com/enrollment-claimed-at-source-update',
    'public_business_contact',
    'new'
  ),
  (
    'e3000000-0000-4000-8000-000000000108',
    'Enrollment Claimed-At Source Update Pair Cafe',
    'enrollment-claimed-at-source-update-pair@mise.test',
    'https://example.com/enrollment-claimed-at-source-update-pair',
    'public_business_contact',
    'new'
  );

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, claimed_at
    ) values (
      'e3000000-0000-4000-8000-000000000201',
      'e3000000-0000-4000-8000-000000000001',
      'e3000000-0000-4000-8000-000000000101',
      'queued',
      now()
    )
  $sql$),
  'Outreach enrollment claim source is required',
  'direct outreach_enrollments insert cannot mint claimed_at on queued without claimed_from_status'
);

-- Soft-seq: stamp approved_at (tip #1789 / alone-OK #1671) on processing
-- null-source reject so sibling processing approved_at tip does not fire
-- first. Overlapping reject shares tip #1791 / alone-OK #1673 exception
-- message on the processing+claimed_at+null-source path. Tip #1790 /
-- alone-OK #1672 does not fire (claimed_at is set).
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, claimed_at, approved_at
    ) values (
      'e3000000-0000-4000-8000-000000000202',
      'e3000000-0000-4000-8000-000000000001',
      'e3000000-0000-4000-8000-000000000102',
      'processing',
      now(),
      now()
    )
  $sql$),
  'Outreach enrollment claim source is required',
  'direct outreach_enrollments insert cannot mint claimed_at on processing without claimed_from_status'
);

-- Soft-seq: stamp approved_at on processing success for coexistence with tip
-- #1789 / alone-OK #1671. Both claim fields already satisfy tip #1790 / #1791 /
-- #1792 / alone-OK #1672 / #1673 / #1674.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, claimed_at, claimed_from_status, approved_at
    ) values (
      'e3000000-0000-4000-8000-000000000203',
      'e3000000-0000-4000-8000-000000000001',
      'e3000000-0000-4000-8000-000000000103',
      'processing',
      now(),
      'ready',
      now()
    )
  $sql$),
  null,
  'direct outreach_enrollments insert with claimed_from_status remains allowed when claimed_at is set'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status
    ) values (
      'e3000000-0000-4000-8000-000000000204',
      'e3000000-0000-4000-8000-000000000001',
      'e3000000-0000-4000-8000-000000000104',
      'queued'
    )
  $sql$),
  null,
  'direct outreach_enrollments insert can open queued without claim source'
);

-- Soft-seq tip-boundary escape: this tip does not require claimed_from_status
-- when claimed_at is absent. Soft contested with tip #1790 / alone-OK #1672 —
-- the Alone-OK processing-without-claimed_at escape cannot succeed under tip,
-- so observe the INSERT-only claimed_at⇒source boundary on contacted instead.
-- Stamp approved_at + last_sent_at for tip #1786 / #1787 / alone-OK #1668 /
-- #1669 coexistence.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, approved_at, last_sent_at
    ) values (
      'e3000000-0000-4000-8000-000000000205',
      'e3000000-0000-4000-8000-000000000001',
      'e3000000-0000-4000-8000-000000000105',
      'contacted',
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_enrollments insert can mint contacted without claimed_at under this tip'
);

-- Soft-seq: stamp approved_at on ready null-source reject for tip #1786 /
-- alone-OK #1668 coexistence so sibling ready approved_at tip does not fire first.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, claimed_at, approved_at
    ) values (
      'e3000000-0000-4000-8000-000000000206',
      'e3000000-0000-4000-8000-000000000001',
      'e3000000-0000-4000-8000-000000000106',
      'ready',
      now(),
      now()
    )
  $sql$),
  'Outreach enrollment claim source is required',
  'direct outreach_enrollments insert cannot mint claimed_at on ready without claimed_from_status'
);

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values (
  'e3000000-0000-4000-8000-000000000207',
  'e3000000-0000-4000-8000-000000000001',
  'e3000000-0000-4000-8000-000000000107',
  'queued'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_enrollments
    set claimed_at = now(),
      updated_at = now()
    where id = 'e3000000-0000-4000-8000-000000000207'
      and status = 'queued'
      and claimed_at is null
  $sql$),
  null,
  'claim UPDATE without claimed_from_status remains allowed (INSERT-only tip)'
);

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values (
  'e3000000-0000-4000-8000-000000000208',
  'e3000000-0000-4000-8000-000000000001',
  'e3000000-0000-4000-8000-000000000108',
  'queued'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_enrollments
    set status = 'processing',
      claimed_at = now(),
      claimed_from_status = 'queued',
      updated_at = now()
    where id = 'e3000000-0000-4000-8000-000000000208'
      and status = 'queued'
  $sql$),
  null,
  'claim UPDATE with claimed_at and claimed_from_status remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
