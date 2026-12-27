-- Outreach campaign inserts that claim paused must carry activated_at.
--
-- `public.outreach_campaigns.activated_at` is nullable because draft /
-- completed rows legitimately leave it null until a later activate UPDATE
-- stamps the timestamp. Soft table constraints only require approved_at when
-- status = 'active' (outreach_campaign_activation_approved). They do not
-- require activated_at when status claims paused. Tip #1684 / draft #1332
-- closes null activated_at on active INSERT only. Hosted pauseCampaign
-- UPDATEs status from active to paused without clearing activated_at, but
-- any INSERT that reaches the table can still mint a paused campaign with
-- activated_at null.
--
-- Authenticated client DML is revoked; service_role retains INSERT and can
-- still mint untimed paused claims directly. Create writers INSERT status =
-- 'draft' with activated_at null until a later activate path stamps evidence
-- on UPDATE before any pause.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'paused' and activated_at is null. Draft / active /
-- completed inserts and pause / activate UPDATEs remain allowed — there is
-- intentionally no NOT NULL / status-implies-timestamp CHECK, because a CHECK
-- would expand beyond this INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent writers. History is never rewritten.
-- Nothing is relaxed.
-- Soft-seq ready cut of alone-OK #1685 / draft #1343 onto tip #1778.
-- Soft contested merge: stamp activated_at on active leave-alone for tip
-- #1778 / #1684 coexistence; stamp activated_at on tip #1778 paused
-- leave-alone so stacked paused guard does not fail tip fixtures; paused
-- fixtures already stamp approved_at for tip #1349. Forward-dated past tip
-- 20261210250000 outreach campaign active activated_at evidence.

create or replace function private.enforce_outreach_campaign_paused_activated_at_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status = 'paused'
    and new.activated_at is null
  then
    raise exception
      'Outreach campaign activation time is required for paused status'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_campaigns_paused_activated_at_evidence
  on public.outreach_campaigns;
create trigger outreach_campaigns_paused_activated_at_evidence
before insert on public.outreach_campaigns
for each row execute function private.enforce_outreach_campaign_paused_activated_at_evidence();

revoke all on function private.enforce_outreach_campaign_paused_activated_at_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_campaign_paused_activated_at_evidence() is
  'Fail closed: outreach_campaigns INSERT requires a non-null activated_at when status is paused. Draft/active/completed inserts and pause/activate UPDATEs remain permitted.';
