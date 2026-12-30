create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' recipe_version_verified_time_actor_evidence.test.sql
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
  ('e1111111-1111-4111-8111-11111111111e', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'recipe-version-verified-time-actor-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('e0000000-0000-4000-8000-00000000000e', 'Recipe Version Verified Time Actor Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('e0000000-0000-4000-8000-00000000000e', 'e1111111-1111-4111-8111-11111111111e', 'manager', 'active');

insert into public.menu_items (id, restaurant_id, name, category, active) values
  (
    'e0000000-0000-4000-8000-000000000091',
    'e0000000-0000-4000-8000-00000000000e',
    'Time Actor Verified Dish',
    'Mains',
    true
  ),
  (
    'e0000000-0000-4000-8000-000000000092',
    'e0000000-0000-4000-8000-00000000000e',
    'Time Actor Draft Dish',
    'Mains',
    true
  ),
  (
    'e0000000-0000-4000-8000-000000000093',
    'e0000000-0000-4000-8000-00000000000e',
    'Time Actor Retired Dish',
    'Mains',
    true
  );

select has_function(
  'private',
  'enforce_recipe_version_verified_time_actor_evidence',
  'recipe version verified time actor evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.recipe_versions (
      restaurant_id, menu_item_id, version_number, status,
      serving_quantity, prep_yield, cooking_yield, effective_from,
      verified_at
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000091',
      1, 'draft',
      1, 1, 1, '2024-01-01T00:00:00Z'::timestamptz,
      '2026-11-30T09:00:00Z'::timestamptz
    )
  $sql$),
  'Recipe version verifier is required',
  'direct recipe_versions insert cannot mint verified_at without verified_by on draft'
);

select is(
  pg_temp.error_of($sql$
    insert into public.recipe_versions (
      restaurant_id, menu_item_id, version_number, status,
      serving_quantity, prep_yield, cooking_yield, effective_from,
      verified_at
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000091',
      2, 'verified',
      1, 1, 1, '2024-02-01T00:00:00Z'::timestamptz,
      '2026-11-30T09:00:00Z'::timestamptz
    )
  $sql$),
  'Recipe version verifier is required',
  'direct recipe_versions insert cannot mint verified_at without verified_by on verified'
);

select is(
  pg_temp.error_of($sql$
    insert into public.recipe_versions (
      restaurant_id, menu_item_id, version_number, status,
      serving_quantity, prep_yield, cooking_yield, effective_from,
      verified_at
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000093',
      1, 'retired',
      1, 1, 1, '2024-03-01T00:00:00Z'::timestamptz,
      '2026-11-30T09:00:00Z'::timestamptz
    )
  $sql$),
  'Recipe version verifier is required',
  'direct recipe_versions insert cannot mint verified_at without verified_by on retired'
);

select is(
  pg_temp.error_of($sql$
    insert into public.recipe_versions (
      id, restaurant_id, menu_item_id, version_number, status,
      serving_quantity, prep_yield, cooking_yield, effective_from,
      verified_at, verified_by
    ) values (
      'e0000000-0000-4000-8000-0000000000aa',
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000091',
      1, 'verified',
      1, 1, 1, '2024-01-01T00:00:00Z'::timestamptz,
      '2026-11-30T09:00:00Z'::timestamptz,
      'e1111111-1111-4111-8111-11111111111e'
    )
  $sql$),
  null,
  'direct recipe_versions insert with matching actor and time remains allowed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.recipe_versions (
      id, restaurant_id, menu_item_id, version_number, status,
      serving_quantity, prep_yield, cooking_yield, effective_from
    ) values (
      'e0000000-0000-4000-8000-0000000000ab',
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000092',
      1, 'draft',
      1, 1, 1, '2024-06-01T00:00:00Z'::timestamptz
    )
  $sql$),
  null,
  'direct recipe_versions insert without verification time remains allowed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.recipe_versions (
      id, restaurant_id, menu_item_id, version_number, status,
      serving_quantity, prep_yield, cooking_yield, effective_from,
      verified_by
    ) values (
      'e0000000-0000-4000-8000-0000000000ac',
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000093',
      1, 'draft',
      1, 1, 1, '2024-07-01T00:00:00Z'::timestamptz,
      'e1111111-1111-4111-8111-11111111111e'
    )
  $sql$),
  'Recipe version verification time is required',
  'tip coexistence: companion actor⇒time tip rejects verified_by without verified_at'
);

select is(
  pg_temp.error_of($sql$
    update public.recipe_versions
    set status = 'verified',
      verified_at = clock_timestamp(),
      verified_by = 'e1111111-1111-4111-8111-11111111111e',
      updated_at = clock_timestamp()
    where id = 'e0000000-0000-4000-8000-0000000000ab'
  $sql$),
  null,
  'verification UPDATE with actor and time remains allowed (INSERT-only tip)'
);

select is(
  pg_temp.error_of($sql$
    update public.recipe_versions
    set verified_by = null
    where id = 'e0000000-0000-4000-8000-0000000000aa'
  $sql$),
  null,
  'anonymization UPDATE may clear verified_by while preserving verified_at (INSERT-only tip)'
);

select is(
  (
    select (verified_by is null and verified_at is not null)
    from public.recipe_versions
    where id = 'e0000000-0000-4000-8000-0000000000aa'
  ),
  true,
  'anonymization UPDATE clears verified_by while preserving verified_at'
);

select * from finish();
rollback;
