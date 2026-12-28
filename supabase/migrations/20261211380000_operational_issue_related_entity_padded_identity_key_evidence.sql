-- operational_issues.related_entity_id / related_entity_type must be unpadded
-- when non-null.
--
-- On current main, public.operational_issues.related_entity_id and
-- related_entity_type are nullable text with no shape CHECK. Leading/trailing
-- whitespace and whitespace-only values are accepted. Hosted
-- private.capture_operational_activity (purchase_recommendations sync) stamps
-- literal 'inventory_item' and inventory_item_id::text, so the happy path
-- stores trimmed correlational related-entity identities. Trusted direct
-- service_role / superuser inserts, fixtures, and future writers can still
-- stamp padding and invent durable related-entity identities that no longer
-- exact-equal sibling activity_events.related_entity_id /
-- related_entity_type correlation used for audit replay and filtering.
--
-- This migration fails closed at the database boundary for every insert path
-- when a non-null related_entity_id or related_entity_type retains
-- leading/trailing whitespace. Null remains a valid unset related-entity
-- identity. Length / ASCII / cntrl locale pins stay with their own tips
-- (including open #617 and #616). Dedupe-key padding stays with #1391.
-- The purchase_recommendations sync trigger is not rewritten.
-- operational_issues remains mutable for status updates; this tip is BEFORE
-- INSERT only for the related-entity identity columns.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and
-- mutation boundaries. Nothing is relaxed. Orthogonal to prior padded
-- identity tips #1382–#1423 (including operational_issues.dedupe_key #1391 and
-- activity related-entity tips #1414/#1416) and soft additive with
-- operational_issues.related_entity_id cntrl locale pin #617 and
-- related_entity_type cntrl locale pin #616.

create or replace function private.enforce_operational_issue_related_entity_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.related_entity_id is not null
     and new.related_entity_id <> btrim(new.related_entity_id) then
    raise exception
      'Operational issue related entity id must be unpadded'
      using errcode = '22023';
  end if;

  if new.related_entity_type is not null
     and new.related_entity_type <> btrim(new.related_entity_type) then
    raise exception
      'Operational issue related entity type must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists operational_issues_related_entity_padded_identity_key_evidence
  on public.operational_issues;
create trigger operational_issues_related_entity_padded_identity_key_evidence
before insert on public.operational_issues
for each row execute function private.enforce_operational_issue_related_entity_padded_identity_key_evidence();

revoke all on function private.enforce_operational_issue_related_entity_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_operational_issue_related_entity_padded_identity_key_evidence() is
  'Fail closed: operational_issues related_entity_id/type must equal btrim when non-null.';

alter table public.operational_issues
  drop constraint if exists operational_issues_related_entity_id_unpadded_check;
alter table public.operational_issues
  add constraint operational_issues_related_entity_id_unpadded_check check (
    related_entity_id is null
    or related_entity_id = btrim(related_entity_id)
  ) not valid;

comment on constraint operational_issues_related_entity_id_unpadded_check
  on public.operational_issues is
  'related_entity_id must equal btrim(related_entity_id) when non-null. NOT VALID skips legacy rows.';

alter table public.operational_issues
  drop constraint if exists operational_issues_related_entity_type_unpadded_check;
alter table public.operational_issues
  add constraint operational_issues_related_entity_type_unpadded_check check (
    related_entity_type is null
    or related_entity_type = btrim(related_entity_type)
  ) not valid;

comment on constraint operational_issues_related_entity_type_unpadded_check
  on public.operational_issues is
  'related_entity_type must equal btrim(related_entity_type) when non-null. NOT VALID skips legacy rows.';
