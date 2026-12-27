-- POS location external_location_id must be unpadded.
--
-- Hosted Square sync inserts `left(location_row->>'external_location_id', 128)`
-- without trimming. Provider IDs are expected to arrive already unpadded, so
-- the hosted path stores clean keys in practice. On current main, every other
-- insert path (trusted direct service_role inserts, future writers, fixtures)
-- can still stamp leading or trailing whitespace onto that NOT NULL identity
-- column.
--
-- There is no trim-equality CHECK today, so padded non-empty values pass and
-- the unique index on (restaurant_id, pos_integration_id, external_location_id)
-- invents a parallel identity beside the unpadded hosted row. Catalog mapping
-- joins and sale resolution that assume one provider location identity can then
-- miss the forged twin or collide on replay.
--
-- This migration fails closed at the database boundary for every insert path
-- when the identity key retains leading/trailing whitespace. Blank and
-- whitespace-only values remain owned by NOT NULL / application writers. Length
-- bounds and control-character pins stay with their own tips if introduced.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- Square sync writer. Nothing is relaxed. Does not rewrite
-- private.complete_square_oauth / catalog sync insert paths. Orthogonal to
-- inventory padded identity #1382 through purchase-decision #1393, POS catalog
-- verified_at/by soft-null tips #1361/#1362/#1374/#1375, and Square location
-- authorize/pause #1113 (soft additive).

create or replace function private.enforce_pos_location_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.external_location_id <> btrim(new.external_location_id) then
    raise exception
      'POS location external location id must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists pos_locations_padded_identity_key_evidence
  on public.pos_locations;
create trigger pos_locations_padded_identity_key_evidence
before insert on public.pos_locations
for each row execute function private.enforce_pos_location_padded_identity_key_evidence();

revoke all on function private.enforce_pos_location_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_pos_location_padded_identity_key_evidence() is
  'Fail closed: pos_locations external_location_id must equal btrim.';

alter table public.pos_locations
  drop constraint if exists pos_locations_external_location_id_unpadded_check;
alter table public.pos_locations
  add constraint pos_locations_external_location_id_unpadded_check check (
    external_location_id = btrim(external_location_id)
  ) not valid;

comment on constraint pos_locations_external_location_id_unpadded_check
  on public.pos_locations is
  'external_location_id must equal btrim(external_location_id). NOT VALID skips legacy rows.';
