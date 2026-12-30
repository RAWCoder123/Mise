-- Restaurant-memory inserts that stamp a decision timestamp must carry the
-- matching correction actor.
--
-- Soft status tips (#1299 / #1308) already require corrected_by / corrected_at
-- when status is confirmed / corrected / dismissed / forgotten / disabled. They
-- do not require corrected_by whenever corrected_at is already stamped. Hosted
-- public.update_restaurant_memory stamps actor and time together via UPDATE.
-- Existing fixtures either leave both null on active inserts or stamp matching
-- pairs on attributed decision inserts.
--
-- On current main, any INSERT that reaches the table can still mint a decision
-- timestamp with a null matching actor — for example status = 'active' with
-- corrected_at set and corrected_by null. That leaves a correction timestamp
-- that audit analysis cannot place onto an attributable actor.
--
-- Authenticated client DML is revoked. Table-owner and SECURITY DEFINER writers
-- can still mint time-without-actor rows directly on INSERT.
--
-- This migration fails closed at the database boundary for every INSERT when a
-- decision timestamp is set and the matching actor is null. Null-time inserts
-- (with or without actor) and anonymization UPDATEs that clear corrected_by
-- while preserving corrected_at remain allowed — there is intentionally no
-- time-implies-actor CHECK, because a CHECK would expand beyond this
-- INSERT-only tip boundary and would block account-deletion anonymization.
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite update_restaurant_memory. History is never rewritten.
-- Nothing is relaxed. Alone-OK vs tip stacks #1263–#1372, including status tips
-- #1299/#1308 and companion actor⇒time tip #1369 / soft-seq ready-cut. Soft
-- contested merge: those decision fixtures already stamp matching pairs. With
-- both pairing tips on the stack, dual leave-alone soft-nulls become
-- tip-coexistence fail expectations. Exception reuses #1299
-- (`Restaurant memory decision actor is required`).

create or replace function private.enforce_restaurant_memory_decision_time_actor_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.corrected_at is not null and new.corrected_by is null then
    raise exception
      'Restaurant memory decision actor is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists restaurant_memory_decision_time_actor_evidence
  on public.restaurant_memories;
create trigger restaurant_memory_decision_time_actor_evidence
before insert on public.restaurant_memories
for each row execute function private.enforce_restaurant_memory_decision_time_actor_evidence();

revoke all on function private.enforce_restaurant_memory_decision_time_actor_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_restaurant_memory_decision_time_actor_evidence() is
  'Fail closed: restaurant_memories INSERT requires corrected_by when corrected_at is set. Null-time inserts and anonymization UPDATEs remain permitted.';
