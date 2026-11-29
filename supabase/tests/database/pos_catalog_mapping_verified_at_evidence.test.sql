create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' pos_catalog_mapping_verified_at_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(9);

create or replace function pg_temp.error_of(statement text)
returns text language plpgsql as $$
begin execute statement; return null;
exception when others then return sqlerrm;
end;
$$;

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('d1111111-1111-4111-8111-11111111111b', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pos-catalog-mapping-verified-at-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('d0000000-0000-4000-8000-00000000000b', 'POS Catalog Mapping Verified At Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('d0000000-0000-4000-8000-00000000000b', 'd1111111-1111-4111-8111-11111111111b', 'manager', 'active');

insert into public.pos_integrations (id, restaurant_id, provider, status) values
  ('d0000000-0000-4000-8000-000000000101', 'd0000000-0000-4000-8000-00000000000b', 'square', 'connected');

insert into public.pos_locations (
  id, restaurant_id, pos_integration_id, external_location_id, display_name, timezone, status
) values
  (
    'd0000000-0000-4000-8000-000000000201',
    'd0000000-0000-4000-8000-00000000000b',
    'd0000000-0000-4000-8000-000000000101',
    'loc-verified-at',
    'Verified At Location',
    'UTC',
    'active'
  );

insert into public.menu_items (id, restaurant_id, name, category, active) values
  (
    'd0000000-0000-4000-8000-000000000301',
    'd0000000-0000-4000-8000-00000000000b',
    'Attributed Verified At Burger',
    'Entree',
    true
  ),
  (
    'd0000000-0000-4000-8000-000000000302',
    'd0000000-0000-4000-8000-00000000000b',
    'Draft Then Verified At Burger',
    'Entree',
    true
  );

select has_function(
  'private',
  'enforce_pos_catalog_mapping_verified_at_evidence',
  'pos catalog mapping verified_at evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,
      external_name, menu_item_id, verification_status, confidence,
      verified_at, verified_by
    ) values (
      'd0000000-0000-4000-8000-00000000000b',
      'd0000000-0000-4000-8000-000000000201',
      'ITEM-NULL-VERIFIED-AT', 'VAR-NULL-VERIFIED-AT',
      'Null Verified At Burger',
      'd0000000-0000-4000-8000-000000000301',
      'verified', 1,
      null, 'd1111111-1111-4111-8111-11111111111b'
    )
  $sql$),
  'POS catalog mapping verification time is required',
  'direct pos_catalog_item_mappings insert cannot mint verified status without verified_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      id, restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,
      external_name, menu_item_id, verification_status, confidence,
      verified_at, verified_by
    ) values (
      'd0000000-0000-4000-8000-000000000401',
      'd0000000-0000-4000-8000-00000000000b',
      'd0000000-0000-4000-8000-000000000201',
      'ITEM-ATTRIBUTED-AT', 'VAR-ATTRIBUTED-AT',
      'Attributed Verified At Burger',
      'd0000000-0000-4000-8000-000000000301',
      'verified', 1,
      '2026-08-10T00:00:00Z'::timestamptz,
      'd1111111-1111-4111-8111-11111111111b'
    )
  $sql$),
  null,
  'direct pos_catalog_item_mappings insert with verified_at remains allowed for verified status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      id, restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,
      external_name, menu_item_id, verification_status, confidence
    ) values (
      'd0000000-0000-4000-8000-000000000402',
      'd0000000-0000-4000-8000-00000000000b',
      'd0000000-0000-4000-8000-000000000201',
      'ITEM-DRAFT-AT', 'VAR-DRAFT-AT',
      'Draft Then Verified At Burger',
      'd0000000-0000-4000-8000-000000000302',
      'draft', 0.5
    )
  $sql$),
  null,
  'direct pos_catalog_item_mappings insert can open draft without verified_at'
);

select is(
  pg_temp.error_of($sql$
    update public.pos_catalog_item_mappings
    set verification_status = 'verified',
      confidence = 1,
      verified_at = clock_timestamp(),
      verified_by = 'd1111111-1111-4111-8111-11111111111b',
      updated_at = clock_timestamp()
    where id = 'd0000000-0000-4000-8000-000000000402'
  $sql$),
  null,
  'verification UPDATE with verified_at remains allowed (INSERT-only tip)'
);

select is(
  (
    select (verified_at is not null)
    from public.pos_catalog_item_mappings
    where id = 'd0000000-0000-4000-8000-000000000402'
  ),
  true,
  'verification UPDATE keeps the stamped verified_at'
);

select is(
  pg_temp.error_of($sql$
    delete from auth.users
    where id = 'd1111111-1111-4111-8111-11111111111b'
  $sql$),
  null,
  'account deletion remains allowed after pos_catalog_item_mappings verification history exists'
);

select is(
  (
    select count(*)
    from public.pos_catalog_item_mappings
    where restaurant_id = 'd0000000-0000-4000-8000-00000000000b'
      and id = 'd0000000-0000-4000-8000-000000000401'
      and verified_by is null
      and verified_at is not null
      and verification_status = 'verified'
  ),
  1::bigint,
  'account deletion anonymizes verified_by while preserving verified_at'
);

select is(
  (
    select count(*)
    from public.pos_catalog_item_mappings
    where restaurant_id = 'd0000000-0000-4000-8000-00000000000b'
      and id = 'd0000000-0000-4000-8000-000000000401'
      and external_catalog_item_id = 'ITEM-ATTRIBUTED-AT'
      and external_variation_id = 'VAR-ATTRIBUTED-AT'
      and menu_item_id = 'd0000000-0000-4000-8000-000000000301'
  ),
  1::bigint,
  'account deletion preserves immutable pos_catalog_item_mappings business fields'
);

select * from finish();
rollback;
