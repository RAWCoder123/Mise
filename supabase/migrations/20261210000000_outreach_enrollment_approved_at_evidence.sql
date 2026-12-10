-- Outreach enrollment inserts that claim ready/contacted/completed must carry
-- approved_at.
--
-- `public.outreach_enrollments.approved_at` is nullable because queued /
-- awaiting_review / processing / replied / suppressed / attention_required
-- rows legitimately leave it null until a later lead-approval UPDATE stamps
-- the timestamp (and webhook reply paths may leave it null forever). Soft
-- table constraints do not require approved_at when status claims ready,
-- contacted, or completed. Tips #1333 / #1334 close null last_sent_at on
-- contacted / completed INSERT only. Hosted lead approval stamps approved_at
-- on UPDATE while status is still queued, and later send-pipeline UPDATEs
-- preserve that approval timestamp, but any INSERT that reaches the table can
-- still mint a ready / contacted / completed enrollment with approved_at null.
--
-- Authenticated client DML is revoked; service_role retains INSERT and can
-- still mint unapproved send-pipeline claims directly. Enrollment writers
-- INSERT status = 'queued' with approved_at null until a later approval path
-- stamps evidence on UPDATE.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is already 'ready', 'contacted', or 'completed' and approved_at is
-- null. Queued / processing / replied / suppressed inserts and approval /
-- send UPDATEs remain allowed — there is intentionally no NOT NULL /
-- status-implies-approval CHECK, because a CHECK would block legitimate
-- queued / reply / suppression rows and expand beyond this INSERT-only tip
-- boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite outreach-agent / outreach-webhook writers. History is never
-- rewritten. Nothing is relaxed.
-- Alone-OK vs tip stacks through #1667, including outreach enrollment
-- contacted/completed last_sent_at (#1333/#1334), processing claimed_at /
-- claimed_from_status (#1335/#1336), and outreach message approved_at
-- (#1337 / ready #1665). Soft contested merge: stamp last_sent_at on
-- contacted / completed null-reject fixtures so this tip coexists with
-- #1333 / #1334; those tips' contacted / completed success fixtures and
-- sibling ready fixtures that omit approved_at need the approval timestamp
-- once this lands. Leave replied / interested / not_interested alone —
-- webhook can reply from queued without a prior approval stamp.

create or replace function private.enforce_outreach_enrollment_approved_at_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status in ('ready', 'contacted', 'completed')
    and new.approved_at is null
  then
    raise exception
      'Outreach enrollment approval time is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_enrollments_approved_at_evidence
  on public.outreach_enrollments;
create trigger outreach_enrollments_approved_at_evidence
before insert on public.outreach_enrollments
for each row execute function private.enforce_outreach_enrollment_approved_at_evidence();

revoke all on function private.enforce_outreach_enrollment_approved_at_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_enrollment_approved_at_evidence() is
  'Fail closed: outreach_enrollments INSERT requires a non-null approved_at when status is ready, contacted, or completed. Queued/processing/replied/suppressed inserts and approval/send UPDATEs remain permitted.';
