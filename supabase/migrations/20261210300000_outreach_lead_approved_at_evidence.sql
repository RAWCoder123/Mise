-- Outreach lead inserts that claim contacted/replied/interested/not_interested
-- must carry approved_at.
--
-- `public.outreach_leads.approved_at` is nullable because new / bounced /
-- unsubscribed / invalid rows legitimately leave it null until an explicit
-- approval UPDATE stamps the timestamp. Soft table constraints only require
-- approved_at (with verified_at) when status = 'approved'. They do not require
-- approval time when status already claims contacted, replied, interested, or
-- not_interested. Hosted lead creation INSERTs status = 'new' with
-- approved_at null; approval UPDATEs stamp approved_at while status becomes
-- approved; later send and reply paths UPDATE into post-funnel statuses and
-- preserve that approval timestamp. Claim / send selection already requires
-- lead.approved_at is not null, but any INSERT that reaches the table can still
-- mint a contacted / reply-outcome lead with approved_at null.
--
-- Authenticated client DML is revoked; service_role retains INSERT and can
-- still mint unapproved post-funnel claims directly. Lead writers INSERT
-- status = 'new' with approved_at null until a later approval path stamps
-- evidence on UPDATE.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'contacted', 'replied', 'interested', or 'not_interested'
-- and approved_at is null. New / approved / bounced / unsubscribed / invalid
-- inserts and approval / send / reply UPDATEs remain allowed — there is
-- intentionally no NOT NULL / status-implies-approval CHECK, because a CHECK
-- would block legitimate new / bounce / unsubscribe rows and expand beyond
-- this INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is never
-- rewritten. Nothing is relaxed.
-- Soft-seq onto tip #1784 (verified_at evidence). Soft contested merge:
-- stamp verified_at on null-reject fixtures so tip #1784 / alone-OK #1677 /
-- draft #1348 (post-funnel verified_at) does not shadow this tip's exact
-- error. Leave new / approved / bounced / unsubscribed / invalid inserts
-- without approved_at alone. Leave verified_at enforcement to tip #1784.
-- Ready re-cut of alone-OK #1676 / draft #1347. Forward-dated past tip
-- 20261210290000 verified_at evidence.

create or replace function private.enforce_outreach_lead_approved_at_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status in ('contacted', 'replied', 'interested', 'not_interested')
    and new.approved_at is null
  then
    raise exception
      'Outreach lead approval time is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_leads_approved_at_evidence
  on public.outreach_leads;
create trigger outreach_leads_approved_at_evidence
before insert on public.outreach_leads
for each row execute function private.enforce_outreach_lead_approved_at_evidence();

revoke all on function private.enforce_outreach_lead_approved_at_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_lead_approved_at_evidence() is
  'Fail closed: outreach_leads INSERT requires a non-null approved_at when status is contacted, replied, interested, or not_interested. New/approved/bounced/unsubscribed/invalid inserts and approval/send/reply UPDATEs remain permitted.';
