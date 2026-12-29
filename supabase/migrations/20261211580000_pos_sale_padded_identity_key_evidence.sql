-- pos_sales provider_* identity keys must be unpadded when non-null.
--
-- On current main, public.pos_sales.provider_location_id,
-- provider_catalog_item_id, and provider_variation_id are nullable and bounded
-- only by length-without-trim plus control-character CHECKs. Hosted Square sync
-- inserts nullif(left(trim(...), 128), ''), so the hosted path stores clean
-- keys in practice. Trusted direct service_role inserts, fixtures, and future
-- writers can still stamp leading or trailing spaces onto those identity
-- columns.
--
-- There is no trim-equality CHECK today, so padded non-empty values invent a
-- parallel provider identity beside the unpadded hosted row. Recipe depletion
-- and planning that resolve sales through exact provider catalog/variation
-- identity can then miss the forged twin or collide when replaying the same
-- sale line under a different source_record_id. Null remains a valid
-- unknown-provider-identity state; whitespace-only values are padded shapes
-- that must fail closed rather than becoming non-null opaque twins of null.
--
-- This migration fails closed at the database boundary for every insert path
-- when a non-null provider identity key retains leading/trailing whitespace.
-- Length bounds, control-character pins, and ASCII-C reattachments stay with
-- their own tips if introduced.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- Square sync writer. Nothing is relaxed. Does not rewrite
-- private.complete_square_oauth / public.service_apply_square_sync_result.
-- Orthogonal to inventory through modifier recipe adjustment padded identity
-- tips #1382–#1396 and soft additive with POS provider-identity ASCII-C pin
-- (#417).

create or replace function private.enforce_pos_sale_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.provider_location_id is not null
     and new.provider_location_id <> btrim(new.provider_location_id) then
    raise exception
      'POS sale provider location id must be unpadded'
      using errcode = '22023';
  end if;

  if new.provider_catalog_item_id is not null
     and new.provider_catalog_item_id <> btrim(new.provider_catalog_item_id) then
    raise exception
      'POS sale provider catalog item id must be unpadded'
      using errcode = '22023';
  end if;

  if new.provider_variation_id is not null
     and new.provider_variation_id <> btrim(new.provider_variation_id) then
    raise exception
      'POS sale provider variation id must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists pos_sales_padded_identity_key_evidence
  on public.pos_sales;
create trigger pos_sales_padded_identity_key_evidence
before insert on public.pos_sales
for each row execute function private.enforce_pos_sale_padded_identity_key_evidence();

revoke all on function private.enforce_pos_sale_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_pos_sale_padded_identity_key_evidence() is
  'Fail closed: pos_sales provider_location_id / provider_catalog_item_id / provider_variation_id must equal btrim when non-null.';

alter table public.pos_sales
  drop constraint if exists pos_sales_provider_location_id_unpadded_check;
alter table public.pos_sales
  add constraint pos_sales_provider_location_id_unpadded_check check (
    provider_location_id is null
    or provider_location_id = btrim(provider_location_id)
  ) not valid;

comment on constraint pos_sales_provider_location_id_unpadded_check
  on public.pos_sales is
  'provider_location_id must equal btrim(provider_location_id) when non-null. NOT VALID skips legacy rows.';

alter table public.pos_sales
  drop constraint if exists pos_sales_provider_catalog_item_id_unpadded_check;
alter table public.pos_sales
  add constraint pos_sales_provider_catalog_item_id_unpadded_check check (
    provider_catalog_item_id is null
    or provider_catalog_item_id = btrim(provider_catalog_item_id)
  ) not valid;

comment on constraint pos_sales_provider_catalog_item_id_unpadded_check
  on public.pos_sales is
  'provider_catalog_item_id must equal btrim(provider_catalog_item_id) when non-null. NOT VALID skips legacy rows.';

alter table public.pos_sales
  drop constraint if exists pos_sales_provider_variation_id_unpadded_check;
alter table public.pos_sales
  add constraint pos_sales_provider_variation_id_unpadded_check check (
    provider_variation_id is null
    or provider_variation_id = btrim(provider_variation_id)
  ) not valid;

comment on constraint pos_sales_provider_variation_id_unpadded_check
  on public.pos_sales is
  'provider_variation_id must equal btrim(provider_variation_id) when non-null. NOT VALID skips legacy rows.';
