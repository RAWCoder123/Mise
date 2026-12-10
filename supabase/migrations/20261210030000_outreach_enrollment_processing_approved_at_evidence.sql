-- Outreach enrollment inserts that claim processing must carry approved_at.
--
-- `public.outreach_enrollments.approved_at` is nullable because queued /
-- awaiting_review / replied / suppressed / attention_required rows
-- legitimately leave it null until a later lead-approval UPDATE stamps the
-- timestamp (and webhook reply paths may leave it null forever). Soft table
-- constraints do not require approved_at when status claims processing. Tip
-- #1338 / ready #1668 close null approved_at on ready / contacted / completed
-- INSERT only; tips #1335 / #1336 close null claimed_at / claimed_from_status
-- on processing INSERT only. Hosted claim selection already requires
-- enrollment.approved_at is not null before UPDATE into processing, and the
-- claim UPDATE preserves that approval timestamp, but any INSERT that reaches
-- the table can still mint a processing enrollment with approved_at null.
--
-- Authenticated client DML is revoked; service_role retains INSERT and can
-- still mint unapproved in-flight claim rows directly. Enrollment writers
-- INSERT status = 'queued' with approved_at null until a later approval path
-- stamps evidence on UPDATE.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'processing' and approved_at is null. Queued /
-- awaiting_review / ready / contacted / completed / replied / suppressed
-- inserts and claim UPDATEs remain allowed — there is intentionally no
-- NOT NULL / status-implies-approval CHECK, because a CHECK would block
-- legitimate queued / reply / suppression rows and expand beyond this
-- INSERT-only tip boundary. Ready / contacted / completed approval-time
-- inserts stay with tip #1338 / ready #1668.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is never
-- rewritten. Nothing is relaxed.
-- Alone-OK vs tip stacks through #1670, including outreach enrollment
-- ready/contacted/completed approved_at (#1338 / #1668), processing claimed_at /
-- claimed_from_status (#1335/#1336), completed last_sent_at (#1334 / #1670),
-- and outreach message tips through #1667. Soft contested merge: stamp
-- claimed_at / claimed_from_status on processing fixtures so this tip
-- coexists with #1335/#1336; stamp approved_at on the sibling ready fixture
-- so this tip coexists with #1668; leave awaiting_review alone — that status
-- precedes lead approval. Leave replied / interested / not_interested alone —
-- webhook can reply from queued without a prior approval stamp.

create or replace function private.enforce_outreach_enrollment_processing_approved_at_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status = 'processing'
    and new.approved_at is null
  then
    raise exception
      'Outreach enrollment processing approval time is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_enrollments_processing_approved_at_evidence
  on public.outreach_enrollments;
create trigger outreach_enrollments_processing_approved_at_evidence
before insert on public.outreach_enrollments
for each row execute function private.enforce_outreach_enrollment_processing_approved_at_evidence();

revoke all on function private.enforce_outreach_enrollment_processing_approved_at_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_enrollment_processing_approved_at_evidence() is
  'Fail closed: outreach_enrollments INSERT requires a non-null approved_at when status is processing. Queued/awaiting_review/ready/contacted/completed/replied/suppressed inserts and claim UPDATEs remain permitted.';
