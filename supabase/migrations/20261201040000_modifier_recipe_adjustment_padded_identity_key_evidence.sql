-- modifier_recipe_adjustments.external_modifier_id must be unpadded.
--
-- On current main, public.modifier_recipe_adjustments.external_modifier_id is
-- NOT NULL and participates in the unique index
-- (restaurant_id, recipe_version_id, external_modifier_id, inventory_item_id).
-- There is no trim-equality CHECK today. Authenticated clients hold SELECT
-- only; service_role holds ALL. There is no hosted application writer that
-- inserts modifier recipe adjustments yet, so every insert path is a trusted
-- direct service_role / fixture / future-writer path that can still stamp
-- leading or trailing whitespace onto that identity column.
--
-- Padded non-empty values therefore invent a parallel unique identity beside
-- an unpadded row for the same recipe version and inventory item. POS sale
-- modifier → recipe adjustment resolution that assumes one provider modifier
-- identity can then miss the forged twin or collide on replay.
--
-- This migration fails closed at the database boundary for every insert path
-- when the identity key retains leading/trailing whitespace. Blank and
-- whitespace-only values remain owned by NOT NULL / application writers.
-- Length bounds and control-character pins stay with their own tips if
-- introduced.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and any
-- future hosted writers. Nothing is relaxed. Orthogonal to inventory through
-- POS catalog mapping padded identity tips #1382–#1395 and ASCII-C
-- modifier_name pins (soft additive with open #602).

create or replace function private.enforce_modifier_recipe_adjustment_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.external_modifier_id <> btrim(new.external_modifier_id) then
    raise exception
      'modifier recipe adjustment external modifier id must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists modifier_recipe_adjustments_padded_identity_key_evidence
  on public.modifier_recipe_adjustments;
create trigger modifier_recipe_adjustments_padded_identity_key_evidence
before insert on public.modifier_recipe_adjustments
for each row execute function private.enforce_modifier_recipe_adjustment_padded_identity_key_evidence();

revoke all on function private.enforce_modifier_recipe_adjustment_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_modifier_recipe_adjustment_padded_identity_key_evidence() is
  'Fail closed: modifier_recipe_adjustments external_modifier_id must equal btrim.';

alter table public.modifier_recipe_adjustments
  drop constraint if exists modifier_recipe_adjustments_external_modifier_id_unpadded_check;
alter table public.modifier_recipe_adjustments
  add constraint modifier_recipe_adjustments_external_modifier_id_unpadded_check check (
    external_modifier_id = btrim(external_modifier_id)
  ) not valid;

comment on constraint modifier_recipe_adjustments_external_modifier_id_unpadded_check
  on public.modifier_recipe_adjustments is
  'external_modifier_id must equal btrim(external_modifier_id). NOT VALID skips legacy rows.';
