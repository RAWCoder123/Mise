-- Inventory-count-session inserts that stamp a workflow timestamp must carry
-- the matching workflow actor.
--
-- Soft CHECKs already require submitted_at / approved_at / cancelled_at when
-- status is submitted / approved / cancelled. Soft status tip #1296 requires
-- the matching actors only when status is already terminal. Neither requires
-- an actor whenever the matching timestamp is already stamped. Hosted submit /
-- approve / cancel writers stamp actor and time together via UPDATE. Existing
-- fixtures either leave both null on in_progress inserts or stamp matching
-- pairs on attributed terminal inserts.
--
-- On current main, any INSERT that reaches the table can still mint a workflow
-- timestamp with a null matching actor — for example status = 'in_progress'
-- with submitted_at set and submitted_by null. That leaves a workflow
-- timestamp that audit analysis cannot place onto an attributable actor.
--
-- Authenticated client DML is revoked. Table-owner and SECURITY DEFINER writers
-- can still mint time-without-actor rows directly on INSERT.
--
-- This migration fails closed at the database boundary for every INSERT when a
-- workflow timestamp is set and the matching actor is null. Null-time inserts
-- (with or without actor) and anonymization UPDATEs that clear actors while
-- preserving times remain allowed — there is intentionally no
-- time-implies-actor CHECK, because a CHECK would expand beyond this
-- INSERT-only tip boundary and would block account-deletion anonymization.
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite any count-session writer. History is never rewritten.
-- Nothing is relaxed.
-- Soft-seq onto tip stacks #1263–#1368 / soft-seq #1923, including status tip
-- #1296/#1839, approved-submit tips #1320/#1321 (soft-seq #1816/#1817), starter
-- attribution #1295/#1840, and companion actor⇒time tip #1368/#1532
-- (soft-seq #1923 @ 20261211690000). Soft contested merge: none — tip
-- attributed fixtures already stamp matching pairs. Soft additive: this tip's
-- attributed approved accept stamps submitted_by / submitted_at so tip
-- #1816/#1817 do not shadow the accept path.

create or replace function private.enforce_inventory_count_session_workflow_time_actor_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.submitted_at is not null and new.submitted_by is null then
    raise exception
      'Inventory count session submitter is required'
      using errcode = '22023';
  end if;

  if new.approved_at is not null and new.approved_by is null then
    raise exception
      'Inventory count session approver is required'
      using errcode = '22023';
  end if;

  if new.cancelled_at is not null and new.cancelled_by is null then
    raise exception
      'Inventory count session canceller is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists inventory_count_sessions_workflow_time_actor_evidence
  on public.inventory_count_sessions;
create trigger inventory_count_sessions_workflow_time_actor_evidence
before insert on public.inventory_count_sessions
for each row execute function private.enforce_inventory_count_session_workflow_time_actor_evidence();

revoke all on function private.enforce_inventory_count_session_workflow_time_actor_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_inventory_count_session_workflow_time_actor_evidence() is
  'Fail closed: inventory_count_sessions INSERT requires submitted_by / approved_by / cancelled_by when the matching workflow timestamp is set. Null-time inserts and anonymization UPDATEs remain permitted.';
