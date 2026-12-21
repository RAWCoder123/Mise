-- POS catalog mapping inserts that claim verified status must carry verified_by.
--
-- `public.pos_catalog_item_mappings.verified_by` is nullable so account-deletion
-- anonymization can clear only the deleted operator's auth identity while
-- preserving the mapping's operational history (ON DELETE SET NULL).
-- Draft / rejected / expired rows legitimately leave verified_by null.
--
-- Hosted sync writers INSERT draft mappings and only later UPDATE into
-- verification_status = 'verified' with a stamped actor via
-- review_pos_catalog_mapping, but any INSERT that reaches the table can still
-- mint a verified claim with verified_by null.
--
-- This migration fails closed at the database boundary for every INSERT
-- (RPC writer, future service inserts, fixture paths) when
-- verification_status is already 'verified' and verified_by is null.
-- Account-deletion anonymization UPDATEs remain allowed — there is
-- intentionally no NOT NULL / status-implies-actor CHECK, because a CHECK
-- would block the ON DELETE SET NULL escape.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite any sync or review writer. History is never rewritten.
-- Nothing is relaxed.

create or replace function private.enforce_pos_catalog_mapping_verified_by_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.verification_status = 'verified'
    and new.verified_by is null
  then
    raise exception
      'POS catalog mapping verifier is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists pos_catalog_item_mappings_verified_by_evidence
  on public.pos_catalog_item_mappings;
create trigger pos_catalog_item_mappings_verified_by_evidence
before insert on public.pos_catalog_item_mappings
for each row execute function private.enforce_pos_catalog_mapping_verified_by_evidence();

revoke all on function private.enforce_pos_catalog_mapping_verified_by_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_pos_catalog_mapping_verified_by_evidence() is
  'Fail closed: pos_catalog_item_mappings INSERT requires a non-null verified_by when verification_status is verified. Draft inserts and verification UPDATEs remain permitted.';
