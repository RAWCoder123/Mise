-- POS catalog mapping external_catalog_item_id / external_variation_id must be unpadded.
--
-- Hosted Square catalog sync inserts
-- `left(catalog_item->>'external_catalog_item_id', 128)` and
-- `left(catalog_item->>'external_variation_id', 128)` without trimming. Provider
-- IDs are expected to arrive already unpadded, so the hosted path stores clean
-- keys in practice. On current main, every other insert path (trusted direct
-- service_role inserts, fixtures, future writers) can still stamp leading or
-- trailing whitespace onto those NOT NULL identity columns.
--
-- There is no trim-equality CHECK today, so padded non-empty values pass and
-- the unique index on (restaurant_id, pos_location_id, external_catalog_item_id,
-- external_variation_id, effective_from) invents a parallel identity beside the
-- unpadded hosted row. Sale/recipe resolution and mapping review that assume one
-- provider catalog identity can then miss the forged twin or collide on replay.
-- Empty external_variation_id remains a valid no-variation identity;
-- whitespace-only variation invents a twin of ''.
--
-- This migration fails closed at the database boundary for every insert path
-- when either identity key retains leading/trailing whitespace. Blank catalog
-- item ids remain owned by NOT NULL / application writers. Length bounds and
-- control-character pins stay with their own tips if introduced.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- Square sync writer. Nothing is relaxed. Does not rewrite
-- private.complete_square_oauth / catalog sync insert paths. Orthogonal to
-- inventory padded identity #1382 through POS location #1394, POS catalog
-- verified_at/by soft-null tips #1361/#1362/#1374/#1375, and ASCII-C POS
-- mapping pins (soft additive).

create or replace function private.enforce_pos_catalog_mapping_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.external_catalog_item_id <> btrim(new.external_catalog_item_id) then
    raise exception
      'POS catalog mapping external catalog item id must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  if new.external_variation_id <> btrim(new.external_variation_id) then
    raise exception
      'POS catalog mapping external variation id must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists pos_catalog_item_mappings_padded_identity_key_evidence
  on public.pos_catalog_item_mappings;
create trigger pos_catalog_item_mappings_padded_identity_key_evidence
before insert on public.pos_catalog_item_mappings
for each row execute function private.enforce_pos_catalog_mapping_padded_identity_key_evidence();

revoke all on function private.enforce_pos_catalog_mapping_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_pos_catalog_mapping_padded_identity_key_evidence() is
  'Fail closed: pos_catalog_item_mappings external_catalog_item_id and external_variation_id must equal btrim.';

alter table public.pos_catalog_item_mappings
  drop constraint if exists pos_catalog_item_mappings_external_catalog_item_id_unpadded_check;
alter table public.pos_catalog_item_mappings
  add constraint pos_catalog_item_mappings_external_catalog_item_id_unpadded_check check (
    external_catalog_item_id = btrim(external_catalog_item_id)
  ) not valid;

comment on constraint pos_catalog_item_mappings_external_catalog_item_id_unpadded_check
  on public.pos_catalog_item_mappings is
  'external_catalog_item_id must equal btrim(external_catalog_item_id). NOT VALID skips legacy rows.';

alter table public.pos_catalog_item_mappings
  drop constraint if exists pos_catalog_item_mappings_external_variation_id_unpadded_check;
alter table public.pos_catalog_item_mappings
  add constraint pos_catalog_item_mappings_external_variation_id_unpadded_check check (
    external_variation_id = btrim(external_variation_id)
  ) not valid;

comment on constraint pos_catalog_item_mappings_external_variation_id_unpadded_check
  on public.pos_catalog_item_mappings is
  'external_variation_id must equal btrim(external_variation_id). NOT VALID skips legacy rows.';
