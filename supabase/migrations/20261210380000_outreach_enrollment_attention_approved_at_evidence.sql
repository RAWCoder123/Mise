-- Outreach enrollment inserts that claim attention_required must carry
-- approved_at.
--
-- `public.outreach_enrollments.approved_at` is nullable because queued /
-- awaiting_review / replied / suppressed rows legitimately leave it null until
-- a later lead-approval UPDATE stamps the timestamp (and webhook reply paths
-- may leave it null forever). Soft table constraints do not require approved_at
-- when status claims attention_required. Tip #1338 / #1668 close null
-- approved_at on ready / contacted / completed INSERT only; tip #1340 / #1671
-- close null approved_at on processing INSERT only.
--
-- Hosted attention transitions are UPDATE-only: the agent marks
-- attention_required from an in-flight processing claim that already required
-- approved_at, and the webhook marks attention_required from contacted /
-- completed after a successful send that likewise required approval.
-- Authenticated client DML is revoked; service_role retains INSERT and can
-- still mint unapproved attention_required rows directly. Enrollment writers
-- INSERT status = 'queued' with approved_at null until a later approval path
-- stamps evidence on UPDATE.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'attention_required' and approved_at is null. Queued /
-- awaiting_review / ready / processing / contacted / completed / replied /
-- suppressed inserts and attention UPDATEs remain allowed — there is
-- intentionally no NOT NULL / status-implies-approval CHECK, because a CHECK
-- would block legitimate queued / reply / suppression rows and expand beyond
-- this INSERT-only tip boundary. Ready / contacted / completed approval-time
-- inserts stay with tip #1338 / #1668. Processing approval-time inserts stay
-- with tip #1340 / #1671. Suppressed remains leave-alone — bounce suppression
-- can UPDATE queued enrollments that never carried approved_at.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is never
-- rewritten. Nothing is relaxed.
-- Soft-seq onto tip stacks through #1792, including outreach enrollment
-- ready/contacted/completed approved_at (#1338 / #1668 / #1786), processing
-- approved_at (#1340 / #1671 / #1789), claim evidence (#1672 / #1673 / #1674 /
-- #1790 / #1791 / #1792), and outreach message cancelled last_error tips.
-- Soft contested merge: stamp approved_at on sibling ready / processing
-- fixtures for #1668 / #1671 / #1786 / #1789, and stamp claim fields on
-- processing seeds for #1672 / #1673 / #1674 / #1790 / #1791 / #1792. Leave
-- awaiting_review alone — that status precedes lead approval. Leave replied /
-- interested / not_interested alone — webhook can reply from queued without a
-- prior approval stamp. Leave suppressed alone — bounce suppression can UPDATE
-- queued enrollments that never carried approved_at. Leave queued alone.

create or replace function private.enforce_outreach_enrollment_attention_approved_at_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status = 'attention_required'
    and new.approved_at is null
  then
    raise exception
      'Outreach enrollment attention approval time is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_enrollments_attention_approved_at_evidence
  on public.outreach_enrollments;
create trigger outreach_enrollments_attention_approved_at_evidence
before insert on public.outreach_enrollments
for each row execute function private.enforce_outreach_enrollment_attention_approved_at_evidence();

revoke all on function private.enforce_outreach_enrollment_attention_approved_at_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_enrollment_attention_approved_at_evidence() is
  'Fail closed: outreach_enrollments INSERT requires a non-null approved_at when status is attention_required. Queued/awaiting_review/ready/processing/contacted/completed/replied/suppressed inserts and attention UPDATEs remain permitted.';
