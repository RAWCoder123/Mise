-- Restaurant-memory inserts that stamp a decision actor must carry the
-- matching correction timestamp.
--
-- Soft status tips (#1299 / #1308) already require corrected_by / corrected_at
-- when status is confirmed / corrected / dismissed / forgotten / disabled. They
-- do not require corrected_at whenever corrected_by is already stamped. Hosted
-- public.update_restaurant_memory stamps actor and time together via UPDATE.
-- Existing fixtures either leave both null on active inserts or stamp matching
-- pairs on attributed decision inserts.
--
-- On current main, any INSERT that reaches the table can still mint a decision
-- actor with a null matching timestamp — for example status = 'active' with
-- corrected_by set and corrected_at null. That leaves an attributed correction
-- stamp that audit analysis cannot place onto a time.
--
-- Authenticated client DML is revoked. Table-owner and SECURITY DEFINER writers
-- can still mint actor-without-time rows directly on INSERT.
--
-- This migration fails closed at the database boundary for every INSERT when a
-- decision actor is set and the matching timestamp is null. Null-actor inserts
-- (with or without time) and decision UPDATEs remain allowed — there is
-- intentionally no actor-implies-time CHECK, because a CHECK would expand
-- beyond this INSERT-only tip boundary. Soft CHECKs, FKs, grants/revokes,
-- tenant isolation, and RLS stay in place. Does not rewrite
-- update_restaurant_memory. History is never rewritten. Nothing is relaxed.
-- Alone-OK vs tip stacks #1263–#1368, including status tips #1299/#1308 and
-- companion time⇒actor tip #1917. Soft contested merge: #1299/#1308 decision
-- fixtures already stamp matching times. With both pairing tips on the stack,
-- dual leave-alone soft-nulls become tip-coexistence fail expectations.

create or replace function private.enforce_restaurant_memory_decision_actor_time_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.corrected_by is not null and new.corrected_at is null then
    raise exception
      'Restaurant memory correction time is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists restaurant_memory_decision_actor_time_evidence
  on public.restaurant_memories;
create trigger restaurant_memory_decision_actor_time_evidence
before insert on public.restaurant_memories
for each row execute function private.enforce_restaurant_memory_decision_actor_time_evidence();

revoke all on function private.enforce_restaurant_memory_decision_actor_time_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_restaurant_memory_decision_actor_time_evidence() is
  'Fail closed: restaurant_memories INSERT requires corrected_at when corrected_by is set. Null-actor inserts and decision UPDATEs remain permitted.';
