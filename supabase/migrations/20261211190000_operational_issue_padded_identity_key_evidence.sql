-- Operational-issue dedupe_key must be unpadded.
--
-- Hosted writers already mint unpadded keys such as
-- format('inventory-risk:%s', inventory_item_id). On current main, every other
-- insert path (service_role direct inserts, future writers) can still stamp
-- leading or trailing whitespace onto that identity column.
--
-- Existing length(trim(...)) CHECKs accept padded non-empty values, so the
-- unique index invents a parallel identity beside the unpadded hosted row and
-- replay can conflict with the hosted store.
--
-- This migration fails closed at the database boundary for every insert path
-- when the identity key retains leading/trailing whitespace. Blank and
-- whitespace-only values remain owned by the existing length CHECK. Length
-- bounds and ASCII/COLLATE pins stay with their own tips.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and
-- mutation boundaries. Nothing is relaxed. Does not rewrite the
-- purchase_recommendations sync trigger that inserts operational_issues.
-- Orthogonal to inventory padded identity #1382, restaurant-task padded
-- identity #1383, supplier-delivery padded identity #1384, finding-decision
-- padded identity #1385, activity-event padded identity #1386, mise-action
-- padded identity #1387, action-outcome padded identity #1388,
-- supplier-confirmation padded identity #1389, restaurant-memory padded
-- identity #1390, soft-null actor/time tips, and operational_issues.dedupe_key
-- ASCII charset pin #456 (soft additive).

create or replace function private.enforce_operational_issue_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.dedupe_key <> btrim(new.dedupe_key) then
    raise exception
      'Operational issue dedupe key must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists operational_issues_padded_identity_key_evidence
  on public.operational_issues;
create trigger operational_issues_padded_identity_key_evidence
before insert on public.operational_issues
for each row execute function private.enforce_operational_issue_padded_identity_key_evidence();

revoke all on function private.enforce_operational_issue_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_operational_issue_padded_identity_key_evidence() is
  'Fail closed: operational_issues dedupe_key must equal btrim.';

alter table public.operational_issues
  drop constraint if exists operational_issues_dedupe_key_unpadded_check;
alter table public.operational_issues
  add constraint operational_issues_dedupe_key_unpadded_check check (
    dedupe_key = btrim(dedupe_key)
  ) not valid;

comment on constraint operational_issues_dedupe_key_unpadded_check
  on public.operational_issues is
  'dedupe_key must equal btrim(dedupe_key). NOT VALID skips legacy rows.';
