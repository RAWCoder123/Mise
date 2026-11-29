-- Outreach campaign inserts that claim paused must carry approved_at.
--
-- `public.outreach_campaigns.approved_at` is nullable because draft /
-- completed rows legitimately leave it null until a later activate UPDATE
-- stamps the timestamp. Soft table constraints only require approved_at when
-- status = 'active' (outreach_campaign_activation_approved). They do not
-- require approved_at when status claims paused. Tip #1343 closes null
-- activated_at on paused INSERT only. Tip #1332 closes null activated_at on
-- active INSERT only. Hosted pauseCampaign UPDATEs status from active to
-- paused without clearing approved_at, but any INSERT that reaches the table
-- can still mint a paused campaign with approved_at null.
--
-- Authenticated client DML is revoked; service_role retains INSERT and can
-- still mint unapproved paused claims directly. Create writers INSERT status =
-- 'draft' with approved_at null until a later activate path stamps evidence
-- on UPDATE before any pause.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'paused' and approved_at is null. Draft / active /
-- completed inserts and pause / activate UPDATEs remain allowed — there is
-- intentionally no NOT NULL / status-implies-approval CHECK, because a CHECK
-- would expand beyond this INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent writers. History is never rewritten.
-- Nothing is relaxed.
-- Alone-OK vs tip stacks #1263–#1348, including outreach campaign
-- activated_at on paused (#1343) and active (#1332). Soft contested merge:
-- fail fixtures stamp activated_at so #1343 does not shadow this tip's exact
-- error; #1343 paused success fixtures already stamp approved_at. Leave draft /
-- active / completed alone.

create or replace function private.enforce_outreach_campaign_paused_approved_at_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status = 'paused'
    and new.approved_at is null
  then
    raise exception
      'Outreach campaign approval time is required for paused status'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_campaigns_paused_approved_at_evidence
  on public.outreach_campaigns;
create trigger outreach_campaigns_paused_approved_at_evidence
before insert on public.outreach_campaigns
for each row execute function private.enforce_outreach_campaign_paused_approved_at_evidence();

revoke all on function private.enforce_outreach_campaign_paused_approved_at_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_campaign_paused_approved_at_evidence() is
  'Fail closed: outreach_campaigns INSERT requires a non-null approved_at when status is paused. Draft/active/completed inserts and pause/activate UPDATEs remain permitted.';
