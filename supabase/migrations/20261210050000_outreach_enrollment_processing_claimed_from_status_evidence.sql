-- Outreach enrollment inserts that claim processing must carry claimed_from_status.
--
-- `public.outreach_enrollments.claimed_from_status` is nullable because queued /
-- awaiting_review / ready / contacted / replied / completed / suppressed /
-- attention_required rows legitimately leave it null until a later claim
-- UPDATE stamps the prior status (and claim-release / timeout paths clear it
-- again). Soft table constraints only validate the enum when the column is
-- set; they do not require claimed_from_status when status claims processing.
-- Tip #1335 / ready #1672 closes null claimed_at on processing INSERT only;
-- tip #1340 / ready #1671 closes null approved_at on processing INSERT only.
-- Hosted claim transitions already stamp claimed_from_status on UPDATE into
-- status = 'processing', but any INSERT that reaches the table can still mint
-- a processing enrollment with claimed_from_status null.
--
-- Authenticated client DML is revoked; service_role retains INSERT and can
-- still mint sourceless processing claims directly. Enrollment writers INSERT
-- status = 'queued' (or ready / awaiting_review) with claimed_from_status null
-- until a later claim path stamps evidence on UPDATE.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'processing' and claimed_from_status is null. Queued /
-- ready / contacted / completed / replied / suppressed inserts and claim
-- UPDATEs remain allowed — there is intentionally no NOT NULL /
-- status-implies-source CHECK, because a CHECK would expand beyond this
-- INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent writers. History is never rewritten.
-- Nothing is relaxed.
-- Alone-OK vs tip stacks through #1672, including processing claimed_at
-- (#1335 / #1672), processing approved_at (#1340 / #1671),
-- ready/contacted/completed approved_at (#1338 / #1668), and
-- contacted/completed last_sent_at (#1333/#1334 / #1669/#1670). Soft contested
-- merge: stamp claimed_at and approved_at on processing fixtures so this tip
-- coexists with #1672/#1671; stamp approved_at/last_sent_at on sibling
-- contacted/ready fixtures for #1668/#1669.

create or replace function private.enforce_outreach_enrollment_processing_claimed_from_status_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status = 'processing'
    and new.claimed_from_status is null
  then
    raise exception
      'Outreach enrollment claim source is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_enrollments_processing_claimed_from_status_evidence
  on public.outreach_enrollments;
create trigger outreach_enrollments_processing_claimed_from_status_evidence
before insert on public.outreach_enrollments
for each row execute function private.enforce_outreach_enrollment_processing_claimed_from_status_evidence();

revoke all on function private.enforce_outreach_enrollment_processing_claimed_from_status_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_enrollment_processing_claimed_from_status_evidence() is
  'Fail closed: outreach_enrollments INSERT requires a non-null claimed_from_status when status is processing. Queued/ready/contacted/completed/replied/suppressed inserts and claim UPDATEs remain permitted.';
