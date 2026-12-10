create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_lead_verified_at_evidence.test.sql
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
  'enforce_outreach_lead_verified_at_evidence',
  'outreach lead verified_at evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_leads (
      id, business_name, email, source_url, contact_basis, status, approved_at
    ) values (
      'e2400000-0000-4000-8000-000000000101',
      'Lead Verified-At Contacted Null Cafe',
      'lead-verified-at-contacted-null@mise.test',
      'https://example.com/lead-verified-at-contacted-null',
      'public_business_contact',
      'contacted',
      now()
    )
  $sql$),
  'Outreach lead verification time is required',
  'direct outreach_leads insert cannot mint contacted status without verified_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_leads (
      id, business_name, email, source_url, contact_basis, status, approved_at
    ) values (
      'e2400000-0000-4000-8000-000000000102',
      'Lead Verified-At Replied Null Cafe',
      'lead-verified-at-replied-null@mise.test',
      'https://example.com/lead-verified-at-replied-null',
      'public_business_contact',
      'replied',
      now()
    )
  $sql$),
  'Outreach lead verification time is required',
  'direct outreach_leads insert cannot mint replied status without verified_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_leads (
      id, business_name, email, source_url, contact_basis, status, approved_at
    ) values (
      'e2400000-0000-4000-8000-000000000103',
      'Lead Verified-At Interested Null Cafe',
      'lead-verified-at-interested-null@mise.test',
      'https://example.com/lead-verified-at-interested-null',
      'public_business_contact',
      'interested',
      now()
    )
  $sql$),
  'Outreach lead verification time is required',
  'direct outreach_leads insert cannot mint interested status without verified_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_leads (
      id, business_name, email, source_url, contact_basis, status, approved_at
    ) values (
      'e2400000-0000-4000-8000-000000000104',
      'Lead Verified-At Not Interested Null Cafe',
      'lead-verified-at-not-interested-null@mise.test',
      'https://example.com/lead-verified-at-not-interested-null',
      'public_business_contact',
      'not_interested',
      now()
    )
  $sql$),
  'Outreach lead verification time is required',
  'direct outreach_leads insert cannot mint not_interested status without verified_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_leads (
      id, business_name, email, source_url, contact_basis, status, approved_at, verified_at
    ) values (
      'e2400000-0000-4000-8000-000000000105',
      'Lead Verified-At Contacted Ok Cafe',
      'lead-verified-at-contacted-ok@mise.test',
      'https://example.com/lead-verified-at-contacted-ok',
      'public_business_contact',
      'contacted',
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_leads insert with verified_at remains allowed for contacted status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_leads (
      id, business_name, email, source_url, contact_basis, status
    ) values (
      'e2400000-0000-4000-8000-000000000106',
      'Lead Verified-At New Cafe',
      'lead-verified-at-new@mise.test',
      'https://example.com/lead-verified-at-new',
      'public_business_contact',
      'new'
    )
  $sql$),
  null,
  'direct outreach_leads insert can open new without verification time'
);

insert into public.outreach_leads (
  id, business_name, email, source_url, contact_basis, status, approved_at, verified_at
) values (
  'e2400000-0000-4000-8000-000000000107',
  'Lead Verified-At Update Ok Cafe',
  'lead-verified-at-update-ok@mise.test',
  'https://example.com/lead-verified-at-update-ok',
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
    where id = 'e2400000-0000-4000-8000-000000000107'
      and status = 'approved'
  $sql$),
  null,
  'approval/send UPDATE with prior verified_at remains allowed (INSERT-only tip)'
);

insert into public.outreach_leads (
  id, business_name, email, source_url, contact_basis, status
) values (
  'e2400000-0000-4000-8000-000000000108',
  'Lead Verified-At Update Null Cafe',
  'lead-verified-at-update-null@mise.test',
  'https://example.com/lead-verified-at-update-null',
  'public_business_contact',
  'new'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_leads
    set status = 'contacted',
      updated_at = now()
    where id = 'e2400000-0000-4000-8000-000000000108'
      and status = 'new'
      and verified_at is null
  $sql$),
  null,
  'send/reply UPDATE without verified_at remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
