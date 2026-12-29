-- Supplier-item inserts that stamp a verifier actor must carry the matching
-- verification timestamp.
--
-- Soft status tips (#1313 / #1314) already require verified_by / verified_at
-- when verification_status is verified. They do not require verified_at
-- whenever verified_by is already stamped. Writers normally INSERT draft
-- supplier items and later UPDATE into verified with actor and time together.
-- Existing fixtures either leave both null on draft inserts or stamp matching
-- pairs on attributed verified inserts.
--
-- On current main, any INSERT that reaches the table can still mint a verifier
-- actor with a null matching timestamp — for example verification_status =
-- 'draft' with verified_by set and verified_at null. That leaves an attributed
-- verification stamp that audit analysis cannot place onto a time.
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
-- History is never rewritten. Nothing is relaxed. Alone-OK vs tip stacks
-- #1263–#1377, including status tips #1313/#1314. Soft contested merge: those
-- verified fixtures already stamp matching times. Exception reuses #1314
-- (`Supplier item verification time is required`).

create or replace function private.enforce_supplier_item_verified_actor_time_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.verified_by is not null and new.verified_at is null then
    raise exception
      'Supplier item verification time is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists supplier_items_verified_actor_time_evidence
  on public.supplier_items;
create trigger supplier_items_verified_actor_time_evidence
before insert on public.supplier_items
for each row execute function private.enforce_supplier_item_verified_actor_time_evidence();

revoke all on function private.enforce_supplier_item_verified_actor_time_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_supplier_item_verified_actor_time_evidence() is
  'Fail closed: supplier_items INSERT requires verified_at when verified_by is set. Null-actor inserts and verification UPDATEs remain permitted.';
