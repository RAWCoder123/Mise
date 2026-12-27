create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' pos_catalog_mapping_verified_actor_time_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(10);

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
  ('a1111111-1111-4111-8111-11111111111a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pos-catalog-mapping-verified-actor-time-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('a0000000-0000-4000-8000-00000000000a', 'POS Catalog Mapping Verified Actor Time Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('a0000000-0000-4000-8000-00000000000a', 'a1111111-1111-4111-8111-11111111111a', 'manager', 'active');

insert into public.pos_integrations (id, restaurant_id, provider, status) values
  ('a0000000-0000-4000-8000-000000000101', 'a0000000-0000-4000-8000-00000000000a', 'square', 'connected');

insert into public.pos_locations (
  id, restaurant_id, pos_integration_id, external_location_id, display_name, timezone, status
) values
  (
    'a0000000-0000-4000-8000-000000000201',
    'a0000000-0000-4000-8000-00000000000a',
    'a0000000-0000-4000-8000-000000000101',
    'loc-verified-actor-time',
    'Verified Actor Time Location',
    'UTC',
    'active'
  );

insert into public.menu_items (id, restaurant_id, name, category, active) values
  (
    'a0000000-0000-4000-8000-000000000301',
    'a0000000-0000-4000-8000-00000000000a',
    'Actor Time Verified Burger',
    'Entree',
    true
  ),
  (
    'a0000000-0000-4000-8000-000000000302',
    'a0000000-0000-4000-8000-00000000000a',
    'Actor Time Draft Burger',
    'Entree',
    true
  );

select has_function(
  'private',
  'enforce_pos_catalog_mapping_verified_actor_time_evidence',
  'pos catalog mapping verified actor time evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,
      external_name, menu_item_id, verification_status, confidence,
      verified_by
    ) values (
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000201',
      'ITEM-ACTOR-TIME-DRAFT', 'VAR-ACTOR-TIME-DRAFT',
      'Null Time Draft Burger',
      'a0000000-0000-4000-8000-000000000301',
      'draft', 0.5,
      'a1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  'POS catalog mapping verification time is required',
  'direct pos_catalog_item_mappings insert cannot mint verified_by without verified_at on draft'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,
      external_name, menu_item_id, verification_status, confidence,
      verified_by
    ) values (
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000201',
      'ITEM-ACTOR-TIME-VERIFIED', 'VAR-ACTOR-TIME-VERIFIED',
      'Null Time Verified Burger',
      'a0000000-0000-4000-8000-000000000301',
      'verified', 1,
      'a1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  'POS catalog mapping verification time is required',
  'direct pos_catalog_item_mappings insert cannot mint verified_by without verified_at on verified'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,
      external_name, menu_item_id, verification_status, confidence,
      verified_by
    ) values (
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000201',
      'ITEM-ACTOR-TIME-REJECTED', 'VAR-ACTOR-TIME-REJECTED',
      'Null Time Rejected Burger',
      'a0000000-0000-4000-8000-000000000301',
      'rejected', 0,
      'a1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  'POS catalog mapping verification time is required',
  'direct pos_catalog_item_mappings insert cannot mint verified_by without verified_at on rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      id, restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,
      external_name, menu_item_id, verification_status, confidence,
      verified_at, verified_by
    ) values (
      'a0000000-0000-4000-8000-000000000401',
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000201',
      'ITEM-ACTOR-TIME-STAMPED', 'VAR-ACTOR-TIME-STAMPED',
      'Stamped Actor Time Burger',
      'a0000000-0000-4000-8000-000000000301',
      'verified', 1,
      '2026-11-30T06:00:00Z'::timestamptz,
      'a1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  null,
  'direct pos_catalog_item_mappings insert with matching actor and time remains allowed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      id, restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,
      external_name, menu_item_id, verification_status, confidence
    ) values (
      'a0000000-0000-4000-8000-000000000402',
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000201',
      'ITEM-ACTOR-TIME-NULL-ACTOR', 'VAR-ACTOR-TIME-NULL-ACTOR',
      'Null Actor Draft Burger',
      'a0000000-0000-4000-8000-000000000302',
      'draft', 0.5
    )
  $sql$),
  null,
  'direct pos_catalog_item_mappings insert without verifier actor remains allowed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      id, restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,
      external_name, menu_item_id, verification_status, confidence,
      verified_at
    ) values (
      'a0000000-0000-4000-8000-000000000403',
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000201',
      'ITEM-ACTOR-TIME-TIME-ONLY', 'VAR-ACTOR-TIME-TIME-ONLY',
      'Time Without Actor Burger',
      'a0000000-0000-4000-8000-000000000302',
      'draft', 0.5,
      '2026-11-30T06:00:00Z'::timestamptz
    )
  $sql$),
  'POS catalog mapping verifier is required',
  'tip coexistence: companion time⇒actor tip rejects verified_at without verified_by'
);

select is(
  pg_temp.error_of($sql$
    update public.pos_catalog_item_mappings
    set verified_by = null
    where id = 'a0000000-0000-4000-8000-000000000401'
  $sql$),
  null,
  'anonymization UPDATE may clear verified_by while preserving verified_at (INSERT-only tip)'
);

select is(
  (
    select (verified_by is null and verified_at is not null)
    from public.pos_catalog_item_mappings
    where id = 'a0000000-0000-4000-8000-000000000401'
  ),
  true,
  'anonymization UPDATE clears verified_by while preserving verified_at'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a1111111-1111-4111-8111-11111111111a', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is(
  pg_temp.error_of($sql$
    select public.review_pos_catalog_mapping(
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000402',
      'a0000000-0000-4000-8000-000000000302',
      'verify'
    )
  $sql$),
  null,
  'hosted review_pos_catalog_mapping can verify a draft mapping (INSERT-only tip)'
);

reset role;

select * from finish();
rollback;
