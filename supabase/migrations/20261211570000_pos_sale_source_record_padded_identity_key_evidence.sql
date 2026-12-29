-- pos_sales.source_record_id must be unpadded when non-null.
--
-- On current main, public.pos_sales.source_record_id is nullable and bounded
-- only by length(trim(...)) between 1 and 200. That CHECK rejects blank and
-- whitespace-only values, but it does not require trim-equality. The partial
-- unique index on (restaurant_id, source_pos, source_record_id) where
-- source_record_id is not null therefore accepts a padded twin beside an
-- unpadded row.
--
-- Hosted Square sync inserts left(sale->>'source_record_id', 200) without
-- trim; the Edge normalizer mints unpadded square_<order>_<uid> keys, so the
-- hosted path stores clean ids in practice. Setup RPCs btrim before insert.
-- Trusted direct service_role inserts, fixtures, and future writers can still
-- stamp leading or trailing spaces and invent a parallel sale-line identity.
-- Idempotent replay, depletion joins, and planning that key sales by exact
-- source_record_id can then miss the forged twin or collide on conflict.
--
-- This migration fails closed at the database boundary for every insert path
-- when a non-null source_record_id retains leading/trailing whitespace. Null
-- remains a valid unknown-source-record state. Length bounds stay with the
-- existing CHECK; ASCII-C reattachments stay with their own tips (#472).
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- Square sync writer. Nothing is relaxed. Does not rewrite
-- private.complete_square_oauth / public.service_apply_square_sync_result /
-- setup sale import RPCs. Orthogonal to POS sale provider_* padded identity
-- tip #1397 and soft additive with source_record_id ASCII-C pin #472.

create or replace function private.enforce_pos_sale_source_record_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.source_record_id is not null
     and new.source_record_id <> btrim(new.source_record_id) then
    raise exception
      'POS sale source record id must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists pos_sales_source_record_padded_identity_key_evidence
  on public.pos_sales;
create trigger pos_sales_source_record_padded_identity_key_evidence
before insert on public.pos_sales
for each row execute function private.enforce_pos_sale_source_record_padded_identity_key_evidence();

revoke all on function private.enforce_pos_sale_source_record_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_pos_sale_source_record_padded_identity_key_evidence() is
  'Fail closed: pos_sales source_record_id must equal btrim when non-null.';

alter table public.pos_sales
  drop constraint if exists pos_sales_source_record_id_unpadded_check;
alter table public.pos_sales
  add constraint pos_sales_source_record_id_unpadded_check check (
    source_record_id is null
    or source_record_id = btrim(source_record_id)
  ) not valid;

comment on constraint pos_sales_source_record_id_unpadded_check
  on public.pos_sales is
  'source_record_id must equal btrim(source_record_id) when non-null. NOT VALID skips legacy rows.';
