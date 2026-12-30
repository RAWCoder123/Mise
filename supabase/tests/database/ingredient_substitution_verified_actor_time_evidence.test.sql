create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' ingredient_substitution_verified_actor_time_evidence.test.sql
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
  ('f1111111-1111-4111-8111-11111111111a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'ingredient-substitution-verified-actor-time-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('f0000000-0000-4000-8000-00000000000a', 'Ingredient Substitution Verified Actor Time Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('f0000000-0000-4000-8000-00000000000a', 'f1111111-1111-4111-8111-11111111111a', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('f0000000-0000-4000-8000-000000000090', 'f0000000-0000-4000-8000-00000000000a', 'Actor Time Produce', 'actor time produce');

insert into public.inventory_items (
  id, restaurant_id, item_name, category, unit, current_quantity,
  par_level, reorder_threshold, estimated_unit_cost, supplier_id, supplier_name,
  canonical_unit, canonical_quantity_per_unit,
  canonical_unit_verification_status, canonical_unit_verified_at, canonical_unit_verified_by
) values
  (
    'f0000000-0000-4000-8000-000000000091', 'f0000000-0000-4000-8000-00000000000a',
    'Roma tomatoes', 'Produce', 'lb', 10, 20, 5, 2.5,
    'f0000000-0000-4000-8000-000000000090', 'Actor Time Produce',
    'g', 453.592, 'verified', now(), 'f1111111-1111-4111-8111-11111111111a'
  ),
  (
    'f0000000-0000-4000-8000-000000000092', 'f0000000-0000-4000-8000-00000000000a',
    'San Marzano tomatoes', 'Produce', 'lb', 8, 16, 4, 3.0,
    'f0000000-0000-4000-8000-000000000090', 'Actor Time Produce',
    'g', 453.592, 'verified', now(), 'f1111111-1111-4111-8111-11111111111a'
  );

select has_function(
  'private',
  'enforce_ingredient_substitution_verified_actor_time_evidence',
  'ingredient substitution verified actor time evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.ingredient_substitutions (
      restaurant_id, source_inventory_item_id, substitute_inventory_item_id,
      source_quantity, substitute_quantity, canonical_unit,
      verification_status, verified_by
    ) values (
      'f0000000-0000-4000-8000-00000000000a',
      'f0000000-0000-4000-8000-000000000091',
      'f0000000-0000-4000-8000-000000000092',
      1, 1, 'g',
      'draft', 'f1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  'Ingredient substitution verification time is required',
  'direct ingredient_substitutions insert cannot mint verified_by without verified_at on draft'
);

select is(
  pg_temp.error_of($sql$
    insert into public.ingredient_substitutions (
      restaurant_id, source_inventory_item_id, substitute_inventory_item_id,
      source_quantity, substitute_quantity, canonical_unit,
      verification_status, verified_by
    ) values (
      'f0000000-0000-4000-8000-00000000000a',
      'f0000000-0000-4000-8000-000000000091',
      'f0000000-0000-4000-8000-000000000092',
      1, 1, 'g',
      'verified', 'f1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  'Ingredient substitution verification time is required',
  'direct ingredient_substitutions insert cannot mint verified_by without verified_at on verified'
);

select is(
  pg_temp.error_of($sql$
    insert into public.ingredient_substitutions (
      restaurant_id, source_inventory_item_id, substitute_inventory_item_id,
      source_quantity, substitute_quantity, canonical_unit,
      verification_status, verified_by
    ) values (
      'f0000000-0000-4000-8000-00000000000a',
      'f0000000-0000-4000-8000-000000000091',
      'f0000000-0000-4000-8000-000000000092',
      1, 1, 'g',
      'rejected', 'f1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  'Ingredient substitution verification time is required',
  'direct ingredient_substitutions insert cannot mint verified_by without verified_at on rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.ingredient_substitutions (
      id, restaurant_id, source_inventory_item_id, substitute_inventory_item_id,
      source_quantity, substitute_quantity, canonical_unit,
      verification_status, verified_at, verified_by
    ) values (
      'f0000000-0000-4000-8000-0000000000aa',
      'f0000000-0000-4000-8000-00000000000a',
      'f0000000-0000-4000-8000-000000000091',
      'f0000000-0000-4000-8000-000000000092',
      1, 1, 'g',
      'verified',
      '2026-11-30T11:00:00Z'::timestamptz,
      'f1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  null,
  'direct ingredient_substitutions insert with matching actor and time remains allowed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.ingredient_substitutions (
      id, restaurant_id, source_inventory_item_id, substitute_inventory_item_id,
      source_quantity, substitute_quantity, canonical_unit,
      verification_status
    ) values (
      'f0000000-0000-4000-8000-0000000000ab',
      'f0000000-0000-4000-8000-00000000000a',
      'f0000000-0000-4000-8000-000000000091',
      'f0000000-0000-4000-8000-000000000092',
      1, 1, 'g',
      'draft'
    )
  $sql$),
  null,
  'direct ingredient_substitutions insert without verifier actor remains allowed'
);

select is(
  pg_temp.error_of($sql$
    insert into public.ingredient_substitutions (
      id, restaurant_id, source_inventory_item_id, substitute_inventory_item_id,
      source_quantity, substitute_quantity, canonical_unit,
      verification_status, verified_at
    ) values (
      'f0000000-0000-4000-8000-0000000000ac',
      'f0000000-0000-4000-8000-00000000000a',
      'f0000000-0000-4000-8000-000000000091',
      'f0000000-0000-4000-8000-000000000092',
      1, 1, 'g',
      'draft',
      '2026-11-30T11:00:00Z'::timestamptz
    )
  $sql$),
  'Ingredient substitution verifier is required',
  'tip coexistence: companion time⇒actor tip rejects verified_at without verified_by'
);

select is(
  pg_temp.error_of($sql$
    update public.ingredient_substitutions
    set verified_by = null
    where id = 'f0000000-0000-4000-8000-0000000000aa'
  $sql$),
  null,
  'anonymization UPDATE may clear verified_by while preserving verified_at (INSERT-only tip)'
);

select is(
  (
    select (verified_by is null and verified_at is not null)
    from public.ingredient_substitutions
    where id = 'f0000000-0000-4000-8000-0000000000aa'
  ),
  true,
  'anonymization UPDATE clears verified_by while preserving verified_at'
);

select is(
  pg_temp.error_of($sql$
    update public.ingredient_substitutions
    set verification_status = 'verified',
      verified_at = clock_timestamp(),
      verified_by = 'f1111111-1111-4111-8111-11111111111a',
      updated_at = clock_timestamp()
    where id = 'f0000000-0000-4000-8000-0000000000ab'
  $sql$),
  null,
  'verification UPDATE with matching actor and time remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
