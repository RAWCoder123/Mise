create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' pos_catalog_mapping_verified_time_actor_evidence.test.sql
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
  ('b1111111-1111-4111-8111-11111111111b', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'pos-catalog-mapping-verified-time-actor-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('b0000000-0000-4000-8000-00000000000b', 'POS Catalog Mapping Verified Time Actor Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('b0000000-0000-4000-8000-00000000000b', 'b1111111-1111-4111-8111-11111111111b', 'manager', 'active');

insert into public.pos_integrations (id, restaurant_id, provider, status) values
  ('b0000000-0000-4000-8000-000000000101', 'b0000000-0000-4000-8000-00000000000b', 'square', 'connected');

insert into public.pos_locations (
  id, restaurant_id, pos_integration_id, external_location_id, display_name, timezone, status
) values
  (
    'b0000000-0000-4000-8000-000000000201',
    'b0000000-0000-4000-8000-00000000000b',
    'b0000000-0000-4000-8000-000000000101',
    'loc-verified-time-actor',
    'Verified Time Actor Location',
    'UTC',
    'active'
  );

insert into public.menu_items (id, restaurant_id, name, category, active) values
  (
    'b0000000-0000-4000-8000-000000000301',
    'b0000000-0000-4000-8000-00000000000b',
    'Time Actor Verified Burger',
    'Entree',
    true
  ),
  (
    'b0000000-0000-4000-8000-000000000302',
    'b0000000-0000-4000-8000-00000000000b',
    'Time Actor Draft Burger',
    'Entree',
    true
  );

select has_function(
  'private',
  'enforce_pos_catalog_mapping_verified_time_actor_evidence',
  'pos catalog mapping verified time actor evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,
      external_name, menu_item_id, verification_status, confidence,
      verified_at
    ) values (
      'b0000000-0000-4000-8000-00000000000b',
      'b0000000-0000-4000-8000-000000000201',
      'ITEM-TIME-ACTOR-DRAFT', 'VAR-TIME-ACTOR-DRAFT',
      'Null Actor Draft Burger',
      'b0000000-0000-4000-8000-000000000301',
      'draft', 0.5,
      '2026-11-30T07:00:00Z'::timestamptz
    )
  $sql$),
  'POS catalog mapping verifier is required',
  'direct pos_catalog_item_mappings insert cannot mint verified_at without verified_by on draft'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,
      external_name, menu_item_id, verification_status, confidence,
      verified_at
    ) values (
      'b0000000-0000-4000-8000-00000000000b',
      'b0000000-0000-4000-8000-000000000201',
      'ITEM-TIME-ACTOR-VERIFIED', 'VAR-TIME-ACTOR-VERIFIED',
      'Null Actor Verified Burger',
      'b0000000-0000-4000-8000-000000000301',
      'verified', 1,
      '2026-11-30T07:00:00Z'::timestamptz
    )
  $sql$),
  'POS catalog mapping verifier is required',
  'direct pos_catalog_item_mappings insert cannot mint verified_at without verified_by on verified'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,
      external_name, menu_item_id, verification_status, confidence,
      verified_at
    ) values (
      'b0000000-0000-4000-8000-00000000000b',
      'b0000000-0000-4000-8000-000000000201',
      'ITEM-TIME-ACTOR-REJECTED', 'VAR-TIME-ACTOR-REJECTED',
      'Null Actor Rejected Burger',
      'b0000000-0000-4000-8000-000000000301',
      'rejected', 0,
      '2026-11-30T07:00:00Z'::timestamptz
    )
  $sql$),
  'POS catalog mapping verifier is required',
  'direct pos_catalog_item_mappings insert cannot mint verified_at without verified_by on rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      id, restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,
      external_name, menu_item_id, verification_status, confidence,
      verified_at, verified_by
    ) values (
      'b0000000-0000-4000-8000-000000000401',
      'b0000000-0000-4000-8000-00000000000b',
      'b0000000-0000-4000-8000-000000000201',
      'ITEM-TIME-ACTOR-STAMPED', 'VAR-TIME-ACTOR-STAMPED',
      'Stamped Time Actor Burger',
      'b0000000-0000-4000-8000-000000000301',
      'verified', 1,
      '2026-11-30T07:00:00Z'::timestamptz,
      'b1111111-1111-4111-8111-11111111111b'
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
      'b0000000-0000-4000-8000-000000000402',
      'b0000000-0000-4000-8000-00000000000b',
      'b0000000-0000-4000-8000-000000000201',
      'ITEM-TIME-ACTOR-NULL-TIME', 'VAR-TIME-ACTOR-NULL-TIME',
      'Null Time Draft Burger',
      'b0000000-0000-4000-8000-000000000302',
      'draft', 0.5
    )
  $sql$),
  null,
  'direct pos_catalog_item_mappings insert without verification time remains allowed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      id, restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,
      external_name, menu_item_id, verification_status, confidence,
      verified_by
    ) values (
      'b0000000-0000-4000-8000-000000000403',
      'b0000000-0000-4000-8000-00000000000b',
      'b0000000-0000-4000-8000-000000000201',
      'ITEM-TIME-ACTOR-ACTOR-ONLY', 'VAR-TIME-ACTOR-ACTOR-ONLY',
      'Actor Without Time Burger',
      'b0000000-0000-4000-8000-000000000302',
      'draft', 0.5,
      'b1111111-1111-4111-8111-11111111111b'
    )
  $sql$),
  'POS catalog mapping verification time is required',
  'tip coexistence: companion actor⇒time tip rejects verified_by without verified_at'
);

select is(
  pg_temp.error_of($sql$
    update public.pos_catalog_item_mappings
    set verified_by = null
    where id = 'b0000000-0000-4000-8000-000000000401'
  $sql$),
  null,
  'anonymization UPDATE may clear verified_by while preserving verified_at (INSERT-only tip)'
);

select is(
  (
    select (verified_by is null and verified_at is not null)
    from public.pos_catalog_item_mappings
    where id = 'b0000000-0000-4000-8000-000000000401'
  ),
  true,
  'anonymization UPDATE clears verified_by while preserving verified_at'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'b1111111-1111-4111-8111-11111111111b', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is(
  pg_temp.error_of($sql$
    select public.review_pos_catalog_mapping(
      'b0000000-0000-4000-8000-00000000000b',
      'b0000000-0000-4000-8000-000000000402',
      'b0000000-0000-4000-8000-000000000302',
      'verify'
    )
  $sql$),
  null,
  'hosted review_pos_catalog_mapping can verify a draft mapping (INSERT-only tip)'
);

reset role;

select * from finish();
rollback;
