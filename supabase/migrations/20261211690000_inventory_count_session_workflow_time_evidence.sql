-- Inventory count-session inserts that stamp a workflow actor must carry the
-- matching workflow timestamp.
--
-- Soft CHECKs already require submitted_at / approved_at / cancelled_at when
-- status is submitted / approved / cancelled. They do not require those
-- timestamps whenever submitted_by / approved_by / cancelled_by is already
-- stamped. Hosted submit / approve / cancel RPCs stamp actor and time together
-- via UPDATE. Existing fixtures either leave both null on in_progress inserts
-- or stamp matching pairs on attributed terminal inserts.
--
-- On current main, any INSERT that reaches the table can still mint a workflow
-- actor with a null matching timestamp — for example status = 'in_progress'
-- with approved_by set and approved_at null, or status = 'approved' with
-- submitted_by set and submitted_at null (soft CHECKs only require submitted_at
-- when status is exactly 'submitted'). That leaves attributed workflow stamps
-- that audit analysis cannot place onto a time.
--
-- Authenticated client DML is revoked. Table-owner and SECURITY DEFINER writers
-- can still mint actor-without-time rows directly on INSERT.
--
-- This migration fails closed at the database boundary for every INSERT when a
-- workflow actor is set and the matching timestamp is null. Null-actor inserts
-- (with or without time) and approve/submit/cancel UPDATEs remain allowed —
-- there is intentionally no actor-implies-time CHECK, because a CHECK would
-- expand beyond this INSERT-only tip boundary. Soft CHECKs, FKs, grants/
-- revokes, tenant isolation, and RLS stay in place. Does not rewrite begin /
-- submit / approve / cancel writers. History is never rewritten. Nothing is
-- relaxed.
-- Soft-seq onto tip stacks #1263–#1367 / soft-seq #1922, including
-- workflow-actor tip #1296/#1839, starter attribution #1295/#1840, and
-- approved-submit tips #1320/#1321 (soft-seq #1816 and approved-submit-time).
-- Soft contested merge: none — tip attributed fixtures already stamp matching
-- pairs; approved-submit-time reject probes fire first alphabetically with
-- their distinct approved-only message. Soft additive with companion
-- time⇒actor tip soft-seq of alone-OK #1533/#1372 — neither tip left an
-- explicit leave-alone soft-null for the opposite direction; coexistence is
-- the dual BEFORE INSERT pair only.

create or replace function private.enforce_inventory_count_session_workflow_time_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.submitted_by is not null and new.submitted_at is null then
    raise exception
      'Inventory count session submit time is required'
      using errcode = '22023';
  end if;

  if new.approved_by is not null and new.approved_at is null then
    raise exception
      'Inventory count session approval time is required'
      using errcode = '22023';
  end if;

  if new.cancelled_by is not null and new.cancelled_at is null then
    raise exception
      'Inventory count session cancel time is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists inventory_count_sessions_workflow_time_evidence
  on public.inventory_count_sessions;
create trigger inventory_count_sessions_workflow_time_evidence
before insert on public.inventory_count_sessions
for each row execute function private.enforce_inventory_count_session_workflow_time_evidence();

revoke all on function private.enforce_inventory_count_session_workflow_time_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_inventory_count_session_workflow_time_evidence() is
  'Fail closed: inventory_count_sessions INSERT requires the matching workflow timestamp when submitted_by / approved_by / cancelled_by is set. Null-actor inserts and workflow UPDATEs remain permitted.';
