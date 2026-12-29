create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' pos_catalog_mapping_verified_by_evidence.test.sql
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
  ('f1111111-1111-4111-8111-11111111111a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pos-catalog-mapping-verified-by-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('f0000000-0000-4000-8000-00000000000a', 'POS Catalog Mapping Verified By Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('f0000000-0000-4000-8000-00000000000a', 'f1111111-1111-4111-8111-11111111111a', 'manager', 'active');

insert into public.pos_integrations (id, restaurant_id, provider, status) values
  ('f0000000-0000-4000-8000-000000000101', 'f0000000-0000-4000-8000-00000000000a', 'square', 'connected');

insert into public.pos_locations (
  id, restaurant_id, pos_integration_id, external_location_id, display_name, timezone, status
) values
  (
    'f0000000-0000-4000-8000-000000000201',
    'f0000000-0000-4000-8000-00000000000a',
    'f0000000-0000-4000-8000-000000000101',
    'loc-verified-by',
    'Verified By Location',
    'UTC',
    'active'
  );

insert into public.menu_items (id, restaurant_id, name, category, active) values
  (
    'f0000000-0000-4000-8000-000000000301',
    'f0000000-0000-4000-8000-00000000000a',
    'Attributed Verified Burger',
    'Entree',
    true
  ),
  (
    'f0000000-0000-4000-8000-000000000302',
    'f0000000-0000-4000-8000-00000000000a',
    'Draft Then Verified Burger',
    'Entree',
    true
  );

select has_function(
  'private',
  'enforce_pos_catalog_mapping_verified_by_evidence',
  'pos catalog mapping verified_by evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,
      external_name, menu_item_id, verification_status, confidence,
      verified_at, verified_by
    ) values (
      'f0000000-0000-4000-8000-00000000000a',
      'f0000000-0000-4000-8000-000000000201',
      'ITEM-NULL-VERIFIER', 'VAR-NULL-VERIFIER',
      'Null Verifier Burger',
      'f0000000-0000-4000-8000-000000000301',
      'verified', 1,
      now(), null
    )
  $sql$),
  'POS catalog mapping verifier is required',
  'direct pos_catalog_item_mappings insert cannot mint verified status without verified_by'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      id, restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,
      external_name, menu_item_id, verification_status, confidence,
      verified_at, verified_by
    ) values (
      'f0000000-0000-4000-8000-000000000401',
      'f0000000-0000-4000-8000-00000000000a',
      'f0000000-0000-4000-8000-000000000201',
      'ITEM-ATTRIBUTED', 'VAR-ATTRIBUTED',
      'Attributed Verified Burger',
      'f0000000-0000-4000-8000-000000000301',
      'verified', 1,
      now(), 'f1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  null,
  'direct pos_catalog_item_mappings insert with verified_by remains allowed for verified status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      id, restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,
      external_name, menu_item_id, verification_status, confidence
    ) values (
      'f0000000-0000-4000-8000-000000000402',
      'f0000000-0000-4000-8000-00000000000a',
      'f0000000-0000-4000-8000-000000000201',
      'ITEM-DRAFT', 'VAR-DRAFT',
      'Draft Then Verified Burger',
      'f0000000-0000-4000-8000-000000000302',
      'draft', 0.5
    )
  $sql$),
  null,
  'direct pos_catalog_item_mappings insert can open draft without verified_by'
);

select is(
  pg_temp.error_of($sql$
    update public.pos_catalog_item_mappings
    set verification_status = 'verified',
      confidence = 1,
      verified_at = clock_timestamp(),
      verified_by = 'f1111111-1111-4111-8111-11111111111a',
      updated_at = clock_timestamp()
    where id = 'f0000000-0000-4000-8000-000000000402'
  $sql$),
  null,
  'verification UPDATE with actor remains allowed (INSERT-only tip)'
);

select is(
  (
    select verified_by
    from public.pos_catalog_item_mappings
    where id = 'f0000000-0000-4000-8000-000000000402'
  ),
  'f1111111-1111-4111-8111-11111111111a'::uuid,
  'verification UPDATE keeps the stamped verified_by'
);

select is(
  pg_temp.error_of($sql$
    delete from auth.users
    where id = 'f1111111-1111-4111-8111-11111111111a'
  $sql$),
  null,
  'account deletion remains allowed after pos_catalog_item_mappings verification history exists'
);

select is(
  (
    select count(*)
    from public.pos_catalog_item_mappings
    where restaurant_id = 'f0000000-0000-4000-8000-00000000000a'
      and id = 'f0000000-0000-4000-8000-000000000401'
      and verified_by is null
      and verification_status = 'verified'
  ),
  1::bigint,
  'account deletion anonymizes verified_by without rewriting verification status'
);

select is(
  (
    select count(*)
    from public.pos_catalog_item_mappings
    where restaurant_id = 'f0000000-0000-4000-8000-00000000000a'
      and id = 'f0000000-0000-4000-8000-000000000401'
      and external_catalog_item_id = 'ITEM-ATTRIBUTED'
      and external_variation_id = 'VAR-ATTRIBUTED'
      and menu_item_id = 'f0000000-0000-4000-8000-000000000301'
  ),
  1::bigint,
  'account deletion preserves immutable pos_catalog_item_mappings business fields'
);

select * from finish();
rollback;
