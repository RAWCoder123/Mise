-- Recipe-version inserts that stamp a verifier actor must carry the matching
-- verification timestamp.
--
-- Soft status tips (#1310 / #1311) already require verified_by / verified_at
-- when status is verified. They do not require verified_at whenever verified_by
-- is already stamped. No hosted recipe-version verify writer exists on current
-- main; verification remains a direct UPDATE that stamps actor and time
-- together. Existing fixtures either leave both null on draft inserts or stamp
-- matching pairs on attributed verified inserts.
--
-- On current main, any INSERT that reaches the table can still mint a verifier
-- actor with a null matching timestamp — for example status = 'draft' with
-- verified_by set and verified_at null. That leaves an attributed verification
-- stamp that audit analysis cannot place onto a time.
--
-- Authenticated client DML is revoked. Table-owner and SECURITY DEFINER writers
-- can still mint actor-without-time rows directly on INSERT.
--
-- This migration fails closed at the database boundary for every INSERT when a
-- verifier actor is set and the matching timestamp is null. Null-actor inserts
-- (with or without time) and verification UPDATEs remain allowed — there is
-- intentionally no actor-implies-time CHECK, because a CHECK would expand
-- beyond this INSERT-only tip boundary. Soft CHECKs, FKs, grants/revokes,
-- tenant isolation, and RLS stay in place. Does not rewrite any verify writer.
-- History is never rewritten. Nothing is relaxed. Soft-seq onto tip stacks
-- #1263–#1375 / soft-seq #1924, including status tips #1310/#1311 (soft-seq
-- `20261210810000` verified_by / `20261210800000` verified_at). Soft contested
-- merge: none — tip verified fixtures already stamp matching times; status
-- verified_at reject probes share this tip's exact exception message. Companion
-- time⇒actor tip #1535/#1377 is not on tip; when both land, leave-alone
-- soft-nulls that allow time without actor become tip-coexistence fail
-- expectations. Exception reuses #1311
-- (`Recipe version verification time is required`).

create or replace function private.enforce_recipe_version_verified_actor_time_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.verified_by is not null and new.verified_at is null then
    raise exception
      'Recipe version verification time is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists recipe_versions_verified_actor_time_evidence
  on public.recipe_versions;
create trigger recipe_versions_verified_actor_time_evidence
before insert on public.recipe_versions
for each row execute function private.enforce_recipe_version_verified_actor_time_evidence();

revoke all on function private.enforce_recipe_version_verified_actor_time_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_recipe_version_verified_actor_time_evidence() is
  'Fail closed: recipe_versions INSERT requires verified_at when verified_by is set. Null-actor inserts and verification UPDATEs remain permitted.';
