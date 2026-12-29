-- restaurant_memories.rule_reference must be unpadded when non-null.
--
-- On current main, public.restaurant_memories.rule_reference is nullable text
-- with no shape CHECK. Leading/trailing whitespace and whitespace-only values
-- are accepted. The column is reserved single-line system correlation text
-- linking a restaurant memory to an autonomy rule (or equivalent rule
-- identity). Trusted direct service_role / superuser inserts and updates,
-- fixtures, and future writers can still stamp padding and invent a durable
-- memory-to-rule correlation identity that no longer exact-equals the sibling
-- restaurant_autonomy_rules / operating-plan rule reference used for replay.
--
-- Open tip #607 adds length(trim) 1..240 + cntrl COLLATE "C", which still
-- accepts padded non-empty values. Soft-null actor/time and dedupe_key padded
-- identity (#1390) stay with their own tips. This migration fails closed at the
-- database boundary for every insert and update path when a non-null
-- rule_reference retains leading/trailing whitespace. Null remains a valid
-- unset rule correlation. Memory writers / correction RPCs are not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and
-- mutation boundaries. Nothing is relaxed. Orthogonal to prior padded identity
-- tips #1382–#1412 (including restaurant_memories.dedupe_key #1390) and soft
-- additive with rule_reference cntrl locale pin #607.

create or replace function private.enforce_restaurant_memory_rule_reference_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.rule_reference is not null
     and new.rule_reference <> btrim(new.rule_reference) then
    raise exception
      'Restaurant memory rule reference must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists restaurant_memories_rule_reference_padded_identity_key_evidence
  on public.restaurant_memories;
create trigger restaurant_memories_rule_reference_padded_identity_key_evidence
before insert or update on public.restaurant_memories
for each row execute function private.enforce_restaurant_memory_rule_reference_padded_identity_key_evidence();

revoke all on function private.enforce_restaurant_memory_rule_reference_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_restaurant_memory_rule_reference_padded_identity_key_evidence() is
  'Fail closed: restaurant_memories rule_reference must equal btrim when non-null.';

alter table public.restaurant_memories
  drop constraint if exists restaurant_memories_rule_reference_unpadded_check;
alter table public.restaurant_memories
  add constraint restaurant_memories_rule_reference_unpadded_check check (
    rule_reference is null
    or rule_reference = btrim(rule_reference)
  ) not valid;

comment on constraint restaurant_memories_rule_reference_unpadded_check
  on public.restaurant_memories is
  'rule_reference must equal btrim(rule_reference) when non-null. NOT VALID skips legacy rows.';
