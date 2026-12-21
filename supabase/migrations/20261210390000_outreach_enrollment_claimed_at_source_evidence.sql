-- Outreach enrollment inserts that stamp claimed_at must carry claimed_from_status.
--
-- `public.outreach_enrollments.claimed_from_status` is nullable because queued /
-- awaiting_review / ready / contacted / replied / completed / suppressed /
-- attention_required rows legitimately leave it null until a later claim
-- UPDATE stamps the prior status (and claim-release / timeout paths clear both
-- claimed_at and claimed_from_status together). Soft table constraints only
-- validate the enum when the column is set; they do not require
-- claimed_from_status whenever claimed_at is already stamped.
--
-- Tip #1335 closes null claimed_at on processing INSERT only. Tip #1336 closes
-- null claimed_from_status on processing INSERT only. Hosted claim transitions
-- already stamp both fields together on UPDATE into status = 'processing', but
-- any INSERT that reaches the table can still mint a non-null claimed_at with
-- claimed_from_status null on queued / ready / contacted / processing / or any
-- other status — a claim timestamp that audit analysis cannot place back onto
-- its prior queue state.
--
-- Authenticated client DML is revoked; service_role retains INSERT and can
-- still mint sourceless claim times directly. Enrollment writers INSERT
-- status = 'queued' (or ready / awaiting_review) with both claim fields null
-- until a later claim path stamps evidence on UPDATE.
--
-- This migration fails closed at the database boundary for every INSERT when
-- claimed_at is already non-null and claimed_from_status is null. Queued /
-- ready / contacted / completed / replied / suppressed inserts without
-- claimed_at, and claim UPDATEs, remain allowed — there is intentionally no
-- NOT NULL / claimed_at-implies-source CHECK, because a CHECK would expand
-- beyond this INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent writers. History is never rewritten.
-- Nothing is relaxed.
-- Soft-seq onto tip #1793: rename past
-- 20261210380000_outreach_enrollment_attention_approved_at_evidence.sql.
-- Soft contested: stamp approved_at on processing null-source/success and
-- ready null-source for tip #1789/#1786/#1671/#1668; overlapping processing
-- null-source reject shares tip #1791/#1673 exception message; Alone-OK
-- processing-without-claimed_at escape replaced by contacted without
-- claimed_at (stamps approved_at + last_sent_at for tip #1786/#1787/#1668/
-- #1669); leave queued alone. Tip stacks through #1793 already include
-- enrollment approved_at, contacted/completed last_sent_at, processing
-- approved_at, processing claimed_at, processing claimed_from_status,
-- claimed_from_status⇒time, and attention approved_at.

create or replace function private.enforce_outreach_enrollment_claimed_at_source_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.claimed_at is not null
    and new.claimed_from_status is null
  then
    raise exception
      'Outreach enrollment claim source is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_enrollments_claimed_at_source_evidence
  on public.outreach_enrollments;
create trigger outreach_enrollments_claimed_at_source_evidence
before insert on public.outreach_enrollments
for each row execute function private.enforce_outreach_enrollment_claimed_at_source_evidence();

revoke all on function private.enforce_outreach_enrollment_claimed_at_source_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_enrollment_claimed_at_source_evidence() is
  'Fail closed: outreach_enrollments INSERT requires a non-null claimed_from_status when claimed_at is set. Queued/ready/contacted/completed/replied/suppressed inserts without claimed_at and claim UPDATEs remain permitted.';
