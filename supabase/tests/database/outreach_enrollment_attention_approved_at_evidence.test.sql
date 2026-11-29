create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_enrollment_attention_approved_at_evidence.test.sql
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
  'enforce_outreach_enrollment_attention_approved_at_evidence',
  'outreach enrollment attention approved_at evidence guard exists'
);

-- Parent campaign + lead fixtures for enrollment FK targets.
insert into public.outreach_campaigns (
  id, name, sender_name, sender_email, reply_to, company_postal_address,
  audience_description, value_proposition, status
) values (
  'e2400000-0000-4000-8000-000000000001',
  'Outreach Enrollment Attention Approved-At Evidence Campaign',
  'Mise Ops',
  'ops-enrollment-attention-approved-at@mise.test',
  'ops-enrollment-attention-approved-at@mise.test',
  '100 Kitchen Lane, Austin, TX 78701',
  'Independent restaurants that need inventory ops',
  'Calm operating intelligence for independent restaurants',
  'draft'
);

insert into public.outreach_leads (
  id, business_name, email, source_url, contact_basis, status
) values
  (
    'e2400000-0000-4000-8000-000000000101',
    'Enrollment Attention Approved-At Null Cafe',
    'enrollment-attention-approved-at-null@mise.test',
    'https://example.com/enrollment-attention-approved-at-null',
    'public_business_contact',
    'new'
  ),
  (
    'e2400000-0000-4000-8000-000000000102',
    'Enrollment Attention Approved-At Ok Cafe',
    'enrollment-attention-approved-at-ok@mise.test',
    'https://example.com/enrollment-attention-approved-at-ok',
    'public_business_contact',
    'new'
  ),
  (
    'e2400000-0000-4000-8000-000000000103',
    'Enrollment Attention Approved-At Queued Cafe',
    'enrollment-attention-approved-at-queued@mise.test',
    'https://example.com/enrollment-attention-approved-at-queued',
    'public_business_contact',
    'new'
  ),
  (
    'e2400000-0000-4000-8000-000000000104',
    'Enrollment Attention Approved-At Processing Cafe',
    'enrollment-attention-approved-at-processing@mise.test',
    'https://example.com/enrollment-attention-approved-at-processing',
    'public_business_contact',
    'new'
  ),
  (
    'e2400000-0000-4000-8000-000000000105',
    'Enrollment Attention Approved-At Ready Cafe',
    'enrollment-attention-approved-at-ready@mise.test',
    'https://example.com/enrollment-attention-approved-at-ready',
    'public_business_contact',
    'new'
  ),
  (
    'e2400000-0000-4000-8000-000000000106',
    'Enrollment Attention Approved-At Update Ok Cafe',
    'enrollment-attention-approved-at-update-ok@mise.test',
    'https://example.com/enrollment-attention-approved-at-update-ok',
    'public_business_contact',
    'new'
  ),
  (
    'e2400000-0000-4000-8000-000000000107',
    'Enrollment Attention Approved-At Update Null Cafe',
    'enrollment-attention-approved-at-update-null@mise.test',
    'https://example.com/enrollment-attention-approved-at-update-null',
    'public_business_contact',
    'new'
  ),
  (
    'e2400000-0000-4000-8000-000000000108',
    'Enrollment Attention Approved-At Explicit Null Cafe',
    'enrollment-attention-approved-at-explicit-null@mise.test',
    'https://example.com/enrollment-attention-approved-at-explicit-null',
    'public_business_contact',
    'new'
  );

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status
    ) values (
      'e2400000-0000-4000-8000-000000000201',
      'e2400000-0000-4000-8000-000000000001',
      'e2400000-0000-4000-8000-000000000101',
      'attention_required'
    )
  $sql$),
  'Outreach enrollment attention approval time is required',
  'direct outreach_enrollments insert cannot mint attention_required status without approved_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, approved_at
    ) values (
      'e2400000-0000-4000-8000-000000000202',
      'e2400000-0000-4000-8000-000000000001',
      'e2400000-0000-4000-8000-000000000102',
      'attention_required',
      now()
    )
  $sql$),
  null,
  'direct outreach_enrollments insert with approved_at remains allowed for attention_required status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status
    ) values (
      'e2400000-0000-4000-8000-000000000203',
      'e2400000-0000-4000-8000-000000000001',
      'e2400000-0000-4000-8000-000000000103',
      'queued'
    )
  $sql$),
  null,
  'direct outreach_enrollments insert can open queued without approval time'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, claimed_at, claimed_from_status
    ) values (
      'e2400000-0000-4000-8000-000000000204',
      'e2400000-0000-4000-8000-000000000001',
      'e2400000-0000-4000-8000-000000000104',
      'processing',
      now(),
      'ready'
    )
  $sql$),
  null,
  'direct outreach_enrollments insert can mint processing without approved_at under this tip'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status
    ) values (
      'e2400000-0000-4000-8000-000000000205',
      'e2400000-0000-4000-8000-000000000001',
      'e2400000-0000-4000-8000-000000000105',
      'ready'
    )
  $sql$),
  null,
  'direct outreach_enrollments insert can mint ready without approved_at under this tip'
);

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status, approved_at
) values (
  'e2400000-0000-4000-8000-000000000206',
  'e2400000-0000-4000-8000-000000000001',
  'e2400000-0000-4000-8000-000000000106',
  'processing',
  now()
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_enrollments
    set status = 'attention_required',
      claimed_at = null,
      claimed_from_status = null,
      updated_at = now()
    where id = 'e2400000-0000-4000-8000-000000000206'
      and status = 'processing'
  $sql$),
  null,
  'attention UPDATE with prior approved_at remains allowed (INSERT-only tip)'
);

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values (
  'e2400000-0000-4000-8000-000000000207',
  'e2400000-0000-4000-8000-000000000001',
  'e2400000-0000-4000-8000-000000000107',
  'queued'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_enrollments
    set status = 'attention_required',
      claimed_at = null,
      claimed_from_status = null,
      updated_at = now()
    where id = 'e2400000-0000-4000-8000-000000000207'
      and status = 'queued'
      and approved_at is null
  $sql$),
  null,
  'attention UPDATE without approved_at remains allowed (INSERT-only tip)'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_enrollments (
      id, campaign_id, lead_id, status, approved_at
    ) values (
      'e2400000-0000-4000-8000-000000000208',
      'e2400000-0000-4000-8000-000000000001',
      'e2400000-0000-4000-8000-000000000108',
      'attention_required',
      null
    )
  $sql$),
  'Outreach enrollment attention approval time is required',
  'direct outreach_enrollments insert cannot mint attention_required status with explicit null approved_at'
);

select * from finish();
rollback;
