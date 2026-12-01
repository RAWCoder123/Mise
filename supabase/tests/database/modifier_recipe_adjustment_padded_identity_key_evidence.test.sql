create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' modifier_recipe_adjustment_padded_identity_key_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(8);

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
  ('a1111111-1111-4111-8111-11111111111f', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-modifier-recipe-adjustment-identity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('a0000000-0000-4000-8000-00000000000f', 'Padded Modifier Recipe Adjustment Identity Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('a0000000-0000-4000-8000-00000000000f', 'a1111111-1111-4111-8111-11111111111f', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('a0000000-0000-4000-8000-00000000010f', 'a0000000-0000-4000-8000-00000000000f', 'Modifier Supplier', 'modifier supplier');

insert into public.menu_items (id, restaurant_id, name, category, active) values
  ('a0000000-0000-4000-8000-00000000020f', 'a0000000-0000-4000-8000-00000000000f', 'Evidence Burger', 'Entree', true);

insert into public.recipe_versions (
  id, restaurant_id, menu_item_id, version_number, status,
  serving_quantity, prep_yield, cooking_yield, effective_from
) values (
  'a0000000-0000-4000-8000-00000000030f',
  'a0000000-0000-4000-8000-00000000000f',
  'a0000000-0000-4000-8000-00000000020f',
  1,
  'draft',
  1,
  1,
  1,
  '2026-12-01T00:00:00Z'
);

insert into public.inventory_items (
  id, restaurant_id, item_name, category, unit, current_quantity, par_level,
  reorder_threshold, estimated_unit_cost, supplier_id, supplier_name, last_updated
) values (
  'a0000000-0000-4000-8000-00000000040f',
  'a0000000-0000-4000-8000-00000000000f',
  'Cheddar',
  'Dairy',
  'g',
  10,
  20,
  5,
  1,
  'a0000000-0000-4000-8000-00000000010f',
  'Modifier Supplier',
  '2026-12-01T00:00:00Z'
);

select has_function(
  'private',
  'enforce_modifier_recipe_adjustment_padded_identity_key_evidence',
  'padded modifier recipe adjustment identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.modifier_recipe_adjustments (
      id, restaurant_id, recipe_version_id, external_modifier_id, modifier_name,
      inventory_item_id, quantity_delta, canonical_unit, verification_status
    ) values (
      'a0000000-0000-4000-8000-000000000501',
      'a0000000-0000-4000-8000-00000000000f',
      'a0000000-0000-4000-8000-00000000030f',
      '  MXXXXPADDEDMODIFIER01  ',
      'Extra Cheese',
      'a0000000-0000-4000-8000-00000000040f',
      28,
      'g',
      'draft'
    )
  $sql$),
  'modifier recipe adjustment external modifier id must be non-blank and unpadded',
  'direct insert rejects padded external_modifier_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.modifier_recipe_adjustments (
      id, restaurant_id, recipe_version_id, external_modifier_id, modifier_name,
      inventory_item_id, quantity_delta, canonical_unit, verification_status
    ) values (
      'a0000000-0000-4000-8000-000000000502',
      'a0000000-0000-4000-8000-00000000000f',
      'a0000000-0000-4000-8000-00000000030f',
      E'\tMXXXXPADDEDMODIFIER02\n',
      'Extra Cheese Tab',
      'a0000000-0000-4000-8000-00000000040f',
      28,
      'g',
      'draft'
    )
  $sql$),
  'modifier recipe adjustment external modifier id must be non-blank and unpadded',
  'direct insert rejects tab/newline-padded external_modifier_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.modifier_recipe_adjustments (
      id, restaurant_id, recipe_version_id, external_modifier_id, modifier_name,
      inventory_item_id, quantity_delta, canonical_unit, verification_status
    ) values (
      'a0000000-0000-4000-8000-000000000503',
      'a0000000-0000-4000-8000-00000000000f',
      'a0000000-0000-4000-8000-00000000030f',
      'MXXXXPADDEDMODIFIER03',
      'Extra Cheese Trimmed',
      'a0000000-0000-4000-8000-00000000040f',
      28,
      'g',
      'draft'
    )
  $sql$),
  null,
  'direct insert accepts trimmed identity keys'
);

select is(
  (select external_modifier_id from public.modifier_recipe_adjustments
    where id = 'a0000000-0000-4000-8000-000000000503'),
  'MXXXXPADDEDMODIFIER03',
  'trimmed external_modifier_id is stored unchanged'
);

select is(
  (select modifier_name from public.modifier_recipe_adjustments
    where id = 'a0000000-0000-4000-8000-000000000503'),
  'Extra Cheese Trimmed',
  'trimmed identity row retains modifier_name'
);

select is(
  pg_temp.error_of($sql$
    insert into public.modifier_recipe_adjustments (
      id, restaurant_id, recipe_version_id, external_modifier_id, modifier_name,
      inventory_item_id, quantity_delta, canonical_unit, verification_status
    ) values (
      'a0000000-0000-4000-8000-000000000504',
      'a0000000-0000-4000-8000-00000000000f',
      'a0000000-0000-4000-8000-00000000030f',
      '  MXXXXPADDEDMODIFIER03  ',
      'Extra Cheese Twin',
      'a0000000-0000-4000-8000-00000000040f',
      28,
      'g',
      'draft'
    )
  $sql$),
  'modifier recipe adjustment external modifier id must be non-blank and unpadded',
  'padded twin of an existing trimmed key is rejected by shape, not uniqueness'
);

select is(
  (select count(*)::integer from public.modifier_recipe_adjustments
    where restaurant_id = 'a0000000-0000-4000-8000-00000000000f'
      and btrim(external_modifier_id) = 'MXXXXPADDEDMODIFIER03'),
  1,
  'only the trimmed identity exists after padded twin is rejected'
);

select * from finish();
rollback;
