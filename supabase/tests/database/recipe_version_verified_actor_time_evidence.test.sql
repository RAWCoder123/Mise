create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' recipe_version_verified_actor_time_evidence.test.sql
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
  ('d1111111-1111-4111-8111-11111111111a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'recipe-version-verified-actor-time-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('d0000000-0000-4000-8000-00000000000a', 'Recipe Version Verified Actor Time Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('d0000000-0000-4000-8000-00000000000a', 'd1111111-1111-4111-8111-11111111111a', 'manager', 'active');

insert into public.menu_items (id, restaurant_id, name, category, active) values
  (
    'd0000000-0000-4000-8000-000000000091',
    'd0000000-0000-4000-8000-00000000000a',
    'Actor Time Verified Dish',
    'Mains',
    true
  ),
  (
    'd0000000-0000-4000-8000-000000000092',
    'd0000000-0000-4000-8000-00000000000a',
    'Actor Time Draft Dish',
    'Mains',
    true
  ),
  (
    'd0000000-0000-4000-8000-000000000093',
    'd0000000-0000-4000-8000-00000000000a',
    'Actor Time Retired Dish',
    'Mains',
    true
  );

select has_function(
  'private',
  'enforce_recipe_version_verified_actor_time_evidence',
  'recipe version verified actor time evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.recipe_versions (
      restaurant_id, menu_item_id, version_number, status,
      serving_quantity, prep_yield, cooking_yield, effective_from,
      verified_by
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'd0000000-0000-4000-8000-000000000091',
      1, 'draft',
      1, 1, 1, '2024-01-01T00:00:00Z'::timestamptz,
      'd1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  'Recipe version verification time is required',
  'direct recipe_versions insert cannot mint verified_by without verified_at on draft'
);

select is(
  pg_temp.error_of($sql$
    insert into public.recipe_versions (
      restaurant_id, menu_item_id, version_number, status,
      serving_quantity, prep_yield, cooking_yield, effective_from,
      verified_by
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'd0000000-0000-4000-8000-000000000091',
      2, 'verified',
      1, 1, 1, '2024-02-01T00:00:00Z'::timestamptz,
      'd1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  'Recipe version verification time is required',
  'direct recipe_versions insert cannot mint verified_by without verified_at on verified'
);

select is(
  pg_temp.error_of($sql$
    insert into public.recipe_versions (
      restaurant_id, menu_item_id, version_number, status,
      serving_quantity, prep_yield, cooking_yield, effective_from,
      verified_by
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'd0000000-0000-4000-8000-000000000093',
      1, 'retired',
      1, 1, 1, '2024-03-01T00:00:00Z'::timestamptz,
      'd1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  'Recipe version verification time is required',
  'direct recipe_versions insert cannot mint verified_by without verified_at on retired'
);

select is(
  pg_temp.error_of($sql$
    insert into public.recipe_versions (
      id, restaurant_id, menu_item_id, version_number, status,
      serving_quantity, prep_yield, cooking_yield, effective_from,
      verified_at, verified_by
    ) values (
      'd0000000-0000-4000-8000-0000000000aa',
      'd0000000-0000-4000-8000-00000000000a',
      'd0000000-0000-4000-8000-000000000091',
      1, 'verified',
      1, 1, 1, '2024-01-01T00:00:00Z'::timestamptz,
      '2026-11-30T08:00:00Z'::timestamptz,
      'd1111111-1111-4111-8111-11111111111a'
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
      'd0000000-0000-4000-8000-0000000000ab',
      'd0000000-0000-4000-8000-00000000000a',
      'd0000000-0000-4000-8000-000000000092',
      1, 'draft',
      1, 1, 1, '2024-06-01T00:00:00Z'::timestamptz
    )
  $sql$),
  null,
  'direct recipe_versions insert without verifier actor remains allowed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.recipe_versions (
      id, restaurant_id, menu_item_id, version_number, status,
      serving_quantity, prep_yield, cooking_yield, effective_from,
      verified_at
    ) values (
      'd0000000-0000-4000-8000-0000000000ac',
      'd0000000-0000-4000-8000-00000000000a',
      'd0000000-0000-4000-8000-000000000093',
      1, 'draft',
      1, 1, 1, '2024-07-01T00:00:00Z'::timestamptz,
      '2026-11-30T08:00:00Z'::timestamptz
    )
  $sql$),
  'Recipe version verifier is required',
  'tip coexistence: companion time⇒actor tip rejects verified_at without verified_by'
);

select is(
  pg_temp.error_of($sql$
    update public.recipe_versions
    set status = 'verified',
      verified_at = clock_timestamp(),
      verified_by = 'd1111111-1111-4111-8111-11111111111a',
      updated_at = clock_timestamp()
    where id = 'd0000000-0000-4000-8000-0000000000ab'
  $sql$),
  null,
  'verification UPDATE with actor and time remains allowed (INSERT-only tip)'
);

select is(
  pg_temp.error_of($sql$
    update public.recipe_versions
    set verified_by = null
    where id = 'd0000000-0000-4000-8000-0000000000aa'
  $sql$),
  null,
  'anonymization UPDATE may clear verified_by while preserving verified_at (INSERT-only tip)'
);

select is(
  (
    select (verified_by is null and verified_at is not null)
    from public.recipe_versions
    where id = 'd0000000-0000-4000-8000-0000000000aa'
  ),
  true,
  'anonymization UPDATE clears verified_by while preserving verified_at'
);

select * from finish();
rollback;
