-- Recipe-version inserts that stamp a verification timestamp must carry the
-- matching verifier actor.
--
-- Soft status tips (#1310 / #1311) already require verified_by / verified_at
-- when status is verified. They do not require verified_by whenever verified_at
-- is already stamped. No hosted recipe-version verify writer exists on current
-- main; verification remains a direct UPDATE that stamps actor and time
-- together. Existing fixtures either leave both null on draft inserts or stamp
-- matching pairs on attributed verified inserts.
--
-- On current main, any INSERT that reaches the table can still mint a
-- verification timestamp with a null matching actor — for example
-- status = 'draft' with verified_at set and verified_by null. That leaves a
-- verification timestamp that audit analysis cannot place onto an attributable
-- actor.
--
-- Authenticated client DML is revoked. Table-owner and SECURITY DEFINER writers
-- can still mint time-without-actor rows directly on INSERT.
--
-- This migration fails closed at the database boundary for every INSERT when a
-- verification timestamp is set and the matching actor is null. Null-time
-- inserts (with or without actor) and anonymization UPDATEs that clear
-- verified_by while preserving verified_at remain allowed — there is
-- intentionally no time-implies-actor CHECK, because a CHECK would expand
-- beyond this INSERT-only tip boundary and would block account-deletion
-- anonymization. Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS
-- stay in place. Does not rewrite any verify writer. History is never rewritten.
-- Nothing is relaxed. Soft-seq onto tip stacks including status tips
-- #1310/#1311 and companion actor⇒time tip #1376 / soft-seq #1925. Soft
-- contested merge: those verified fixtures already stamp matching pairs. With
-- both pairing tips on the stack, dual leave-alone soft-nulls become
-- tip-coexistence fail expectations.
-- Exception reuses #1310 (`Recipe version verifier is required`).

create or replace function private.enforce_recipe_version_verified_time_actor_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.verified_at is not null and new.verified_by is null then
    raise exception
      'Recipe version verifier is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists recipe_versions_verified_time_actor_evidence
  on public.recipe_versions;
create trigger recipe_versions_verified_time_actor_evidence
before insert on public.recipe_versions
for each row execute function private.enforce_recipe_version_verified_time_actor_evidence();

revoke all on function private.enforce_recipe_version_verified_time_actor_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_recipe_version_verified_time_actor_evidence() is
  'Fail closed: recipe_versions INSERT requires verified_by when verified_at is set. Null-time inserts and anonymization UPDATEs remain permitted.';
