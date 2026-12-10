create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_lead_approved_at_evidence.test.sql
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
  'enforce_outreach_lead_approved_at_evidence',
  'outreach lead approved_at evidence guard exists'
);

-- Soft-seq vs sibling tip #1348: stamp verified_at on null-reject fixtures so
-- the verified_at tip does not shadow this tip's exact error message.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_leads (
      id, business_name, email, source_url, contact_basis, status, verified_at
    ) values (
      'e2300000-0000-4000-8000-000000000101',
      'Lead Approved-At Contacted Null Cafe',
      'lead-approved-at-contacted-null@mise.test',
      'https://example.com/lead-approved-at-contacted-null',
      'public_business_contact',
      'contacted',
      now()
    )
  $sql$),
  'Outreach lead approval time is required',
  'direct outreach_leads insert cannot mint contacted status without approved_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_leads (
      id, business_name, email, source_url, contact_basis, status, verified_at
    ) values (
      'e2300000-0000-4000-8000-000000000102',
      'Lead Approved-At Replied Null Cafe',
      'lead-approved-at-replied-null@mise.test',
      'https://example.com/lead-approved-at-replied-null',
      'public_business_contact',
      'replied',
      now()
    )
  $sql$),
  'Outreach lead approval time is required',
  'direct outreach_leads insert cannot mint replied status without approved_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_leads (
      id, business_name, email, source_url, contact_basis, status, verified_at
    ) values (
      'e2300000-0000-4000-8000-000000000103',
      'Lead Approved-At Interested Null Cafe',
      'lead-approved-at-interested-null@mise.test',
      'https://example.com/lead-approved-at-interested-null',
      'public_business_contact',
      'interested',
      now()
    )
  $sql$),
  'Outreach lead approval time is required',
  'direct outreach_leads insert cannot mint interested status without approved_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_leads (
      id, business_name, email, source_url, contact_basis, status, verified_at
    ) values (
      'e2300000-0000-4000-8000-000000000104',
      'Lead Approved-At Not Interested Null Cafe',
      'lead-approved-at-not-interested-null@mise.test',
      'https://example.com/lead-approved-at-not-interested-null',
      'public_business_contact',
      'not_interested',
      now()
    )
  $sql$),
  'Outreach lead approval time is required',
  'direct outreach_leads insert cannot mint not_interested status without approved_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_leads (
      id, business_name, email, source_url, contact_basis, status, approved_at, verified_at
    ) values (
      'e2300000-0000-4000-8000-000000000105',
      'Lead Approved-At Contacted Ok Cafe',
      'lead-approved-at-contacted-ok@mise.test',
      'https://example.com/lead-approved-at-contacted-ok',
      'public_business_contact',
      'contacted',
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_leads insert with approved_at remains allowed for contacted status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_leads (
      id, business_name, email, source_url, contact_basis, status
    ) values (
      'e2300000-0000-4000-8000-000000000106',
      'Lead Approved-At New Cafe',
      'lead-approved-at-new@mise.test',
      'https://example.com/lead-approved-at-new',
      'public_business_contact',
      'new'
    )
  $sql$),
  null,
  'direct outreach_leads insert can open new without approval time'
);

insert into public.outreach_leads (
  id, business_name, email, source_url, contact_basis, status, approved_at, verified_at
) values (
  'e2300000-0000-4000-8000-000000000107',
  'Lead Approved-At Update Ok Cafe',
  'lead-approved-at-update-ok@mise.test',
  'https://example.com/lead-approved-at-update-ok',
  'public_business_contact',
  'approved',
  now(),
  now()
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_leads
    set status = 'contacted',
      updated_at = now()
    where id = 'e2300000-0000-4000-8000-000000000107'
      and status = 'approved'
  $sql$),
  null,
  'approval/send UPDATE with prior approved_at remains allowed (INSERT-only tip)'
);

insert into public.outreach_leads (
  id, business_name, email, source_url, contact_basis, status
) values (
  'e2300000-0000-4000-8000-000000000108',
  'Lead Approved-At Update Null Cafe',
  'lead-approved-at-update-null@mise.test',
  'https://example.com/lead-approved-at-update-null',
  'public_business_contact',
  'new'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_leads
    set status = 'contacted',
      updated_at = now()
    where id = 'e2300000-0000-4000-8000-000000000108'
      and status = 'new'
      and approved_at is null
  $sql$),
  null,
  'send/reply UPDATE without approved_at remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
