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
-- Tip #1790 / alone-OK #1672 closes null claimed_at on processing INSERT only.
-- Tip #1791 / alone-OK #1673 closes null claimed_from_status on processing
-- INSERT only. Tip #1360 closes null claimed_from_status whenever claimed_at is
-- already set on any INSERT. Tip #1789 / alone-OK #1671 closes null approved_at
-- on processing INSERT only; tip #1786 / alone-OK #1668 closes null approved_at
-- on ready/contacted/completed INSERT only. Tip #1787 / alone-OK #1669 and tip
-- #1788 / alone-OK #1670 close null last_sent_at on contacted/completed INSERT
-- only. Hosted claim transitions already stamp both claim fields together on
-- UPDATE into status = 'processing', but any INSERT that reaches the table can
-- still mint a non-null claimed_from_status with claimed_at null on queued /
-- ready / contacted / processing / or any other status — a claim-source label
-- that audit analysis cannot place onto a claim time.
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
-- Soft-seq onto tip stacks through #1791, including processing claimed_at
-- (#1790 / #1672), processing claimed_from_status (#1791 / #1673), processing
-- approved_at (#1789 / #1671), ready/contacted/completed approved_at
-- (#1786 / #1668), and contacted/completed last_sent_at (#1787/#1788 /
-- #1669/#1670). Soft contested merge: companion #1360 (not yet on tip) —
-- overlapping success fixtures stamp both claim fields; overlapping
-- processing+claimed_from_status+null-claimed_at reject raises the same
-- exception message as #1790/#1672. Soft-seq: stamp approved_at on processing
-- and ready fixtures for #1789/#1786; stamp approved_at + last_sent_at on the
-- tip-boundary contacted escape for #1786/#1787. Soft contested with tip
-- #1791: the Alone-OK processing-without-claimed_from_status escape is
-- replaced by a contacted without-source escape under tip. Leave queued alone.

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
