-- Outreach enrollment inserts that stamp claimed_from_status must carry claimed_at.
--
-- `public.outreach_enrollments.claimed_at` is nullable because queued /
-- awaiting_review / ready / contacted / replied / completed / suppressed /
-- attention_required rows legitimately leave it null until a later claim
-- UPDATE stamps the claim time (and claim-release / timeout paths clear both
-- claimed_at and claimed_from_status together). Soft table constraints only
-- validate the claimed_from_status enum when the column is set; they do not
-- require claimed_at whenever claimed_from_status is already stamped.
--
-- Tip #1335 closes null claimed_at on processing INSERT only. Tip #1336 closes
-- null claimed_from_status on processing INSERT only. Tip #1360 closes null
-- claimed_from_status whenever claimed_at is already set on any INSERT.
-- Hosted claim transitions already stamp both fields together on UPDATE into
-- status = 'processing', but any INSERT that reaches the table can still mint
-- a non-null claimed_from_status with claimed_at null on queued / ready /
-- contacted / processing / or any other status — a claim-source label that
-- audit analysis cannot place onto a claim time.
--
-- Authenticated client DML is revoked; service_role retains INSERT and can
-- still mint timeless claim sources directly. Enrollment writers INSERT
-- status = 'queued' (or ready / awaiting_review) with both claim fields null
-- until a later claim path stamps evidence on UPDATE.
--
-- This migration fails closed at the database boundary for every INSERT when
-- claimed_from_status is already non-null and claimed_at is null. Queued /
-- ready / contacted / completed / replied / suppressed inserts without
-- claimed_from_status, and claim UPDATEs, remain allowed — there is
-- intentionally no NOT NULL / claimed_from_status-implies-time CHECK, because
-- a CHECK would expand beyond this INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent writers. History is never rewritten.
-- Nothing is relaxed.
-- Alone-OK vs tip stacks #1263–#1363, including processing claimed_at (#1335),
-- processing claimed_from_status (#1336), and claimed_at⇒source (#1360). Soft
-- contested merge: companion claimed_at⇒source tip #1360 only — overlapping
-- success fixtures already stamp both fields together, and the overlapping
-- processing+claimed_from_status+null-claimed_at reject path raises the same
-- exception message as #1335. Leave queued/ready/contacted inserts without
-- claimed_from_status alone.

create or replace function private.enforce_outreach_enrollment_claimed_from_status_time_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.claimed_from_status is not null
    and new.claimed_at is null
  then
    raise exception
      'Outreach enrollment claim time is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_enrollments_claimed_from_status_time_evidence
  on public.outreach_enrollments;
create trigger outreach_enrollments_claimed_from_status_time_evidence
before insert on public.outreach_enrollments
for each row execute function private.enforce_outreach_enrollment_claimed_from_status_time_evidence();

revoke all on function private.enforce_outreach_enrollment_claimed_from_status_time_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_enrollment_claimed_from_status_time_evidence() is
  'Fail closed: outreach_enrollments INSERT requires a non-null claimed_at when claimed_from_status is set. Queued/ready/contacted/completed/replied/suppressed inserts without claimed_from_status and claim UPDATEs remain permitted.';
