-- Restaurant-memory dedupe_key must be unpadded.
--
-- Hosted writers already mint unpadded dedupe keys (for example
-- format('supplier-delivery-outcome:%s', lower(trim(supplier_name)))). On
-- current main, every other insert path (service_role direct inserts, future
-- writers) can still stamp leading or trailing whitespace onto that identity
-- column.
--
-- Existing length(trim(...)) CHECKs accept padded non-empty values, so the
-- unique index invents a parallel identity beside the unpadded hosted row and
-- replay can conflict with the hosted store.
--
-- Mid-string spaces remain valid for supplier-name legacy keys. This migration
-- fails closed at the database boundary for every insert path when the identity
-- key retains leading/trailing whitespace. Blank and whitespace-only values
-- remain owned by the existing length CHECK. Length bounds and cntrl/COLLATE
-- pins stay with their own tips.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and
-- mutation boundaries. Nothing is relaxed. Does not rewrite hosted memory
-- writers. Orthogonal to inventory padded identity #1382, restaurant-task
-- padded identity #1383, supplier-delivery padded identity #1384,
-- finding-decision padded identity #1385, activity-event padded identity
-- #1386, mise-action padded identity #1387, action-outcome padded identity
-- #1388, supplier-confirmation padded identity #1389, soft-null actor/time
-- tips, and restaurant_memories.dedupe_key cntrl COLLATE pin #570.

create or replace function private.enforce_restaurant_memory_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.dedupe_key <> btrim(new.dedupe_key) then
    raise exception
      'Restaurant memory dedupe key must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists restaurant_memories_padded_identity_key_evidence
  on public.restaurant_memories;
create trigger restaurant_memories_padded_identity_key_evidence
before insert on public.restaurant_memories
for each row execute function private.enforce_restaurant_memory_padded_identity_key_evidence();

revoke all on function private.enforce_restaurant_memory_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_restaurant_memory_padded_identity_key_evidence() is
  'Fail closed: restaurant_memories dedupe_key must equal btrim.';

alter table public.restaurant_memories
  drop constraint if exists restaurant_memories_dedupe_key_unpadded_check;
alter table public.restaurant_memories
  add constraint restaurant_memories_dedupe_key_unpadded_check check (
    dedupe_key = btrim(dedupe_key)
  ) not valid;

comment on constraint restaurant_memories_dedupe_key_unpadded_check
  on public.restaurant_memories is
  'dedupe_key must equal btrim(dedupe_key). NOT VALID skips legacy rows.';
