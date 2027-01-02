-- MISE-005D: pin inventory canonical-unit helpers to one locale.
--
-- MISE-005A fixed normalize_purchase_item_key for the same reason. These two
-- IMMUTABLE helpers decide whether an inventory storage unit is a verified
-- standard (g / ml / each) and which conversion factor applies. They call
-- lower() and trim() without a collation, so the key they compute inherits
-- LC_CTYPE. This cluster runs libc en_US.UTF-8. Under a Turkish locale,
-- lower('I') is U+0131 (dotless i), so ASCII labels such as KILOGRAM would
-- stop matching the WHEN arms that expect kilogram. The helpers also back
-- BEFORE INSERT/UPDATE triggers on inventory_items; a ctype change that
-- moved the recomputed key would flip verified rows to draft (or the reverse)
-- on restore, silently rewriting count-time canonical authority.
--
-- Every case change is pinned to COLLATE "C". Vocabulary is unchanged from the
-- current main helpers; later unit-alias tips that replace these functions must
-- retain the C-locale pin (preferably inside normalize_standard_unit_key).

create or replace function private.canonical_unit_for_standard_unit(p_unit text)
returns text
language sql
immutable
security invoker
set search_path = ''
as $$
  select case
    pg_catalog.lower(pg_catalog.btrim(coalesce(p_unit, '')) collate "C") collate "C"
    when 'g' then 'g'
    when 'gram' then 'g'
    when 'grams' then 'g'
    when 'kg' then 'g'
    when 'kilogram' then 'g'
    when 'kilograms' then 'g'
    when 'oz' then 'g'
    when 'ounce' then 'g'
    when 'ounces' then 'g'
    when 'lb' then 'g'
    when 'lbs' then 'g'
    when 'pound' then 'g'
    when 'pounds' then 'g'
    when 'ml' then 'ml'
    when 'milliliter' then 'ml'
    when 'milliliters' then 'ml'
    when 'l' then 'ml'
    when 'liter' then 'ml'
    when 'liters' then 'ml'
    when 'tsp' then 'ml'
    when 'teaspoon' then 'ml'
    when 'teaspoons' then 'ml'
    when 'tbsp' then 'ml'
    when 'tablespoon' then 'ml'
    when 'tablespoons' then 'ml'
    when 'fl oz' then 'ml'
    when 'fluid ounce' then 'ml'
    when 'fluid ounces' then 'ml'
    when 'each' then 'each'
    when 'ea' then 'each'
    when 'count' then 'each'
    when 'unit' then 'each'
    else null
  end
$$;

create or replace function private.canonical_quantity_per_standard_unit(p_unit text)
returns numeric
language sql
immutable
security invoker
set search_path = ''
as $$
  select case
    pg_catalog.lower(pg_catalog.btrim(coalesce(p_unit, '')) collate "C") collate "C"
    when 'g' then 1
    when 'gram' then 1
    when 'grams' then 1
    when 'kg' then 1000
    when 'kilogram' then 1000
    when 'kilograms' then 1000
    when 'oz' then 28.349523125
    when 'ounce' then 28.349523125
    when 'ounces' then 28.349523125
    when 'lb' then 453.59237
    when 'lbs' then 453.59237
    when 'pound' then 453.59237
    when 'pounds' then 453.59237
    when 'ml' then 1
    when 'milliliter' then 1
    when 'milliliters' then 1
    when 'l' then 1000
    when 'liter' then 1000
    when 'liters' then 1000
    when 'tsp' then 4.92892159375
    when 'teaspoon' then 4.92892159375
    when 'teaspoons' then 4.92892159375
    when 'tbsp' then 14.78676478125
    when 'tablespoon' then 14.78676478125
    when 'tablespoons' then 14.78676478125
    when 'fl oz' then 29.5735295625
    when 'fluid ounce' then 29.5735295625
    when 'fluid ounces' then 29.5735295625
    when 'each' then 1
    when 'ea' then 1
    when 'count' then 1
    when 'unit' then 1
    else null
  end
$$;

revoke all on function private.canonical_unit_for_standard_unit(text)
  from public, anon, authenticated, service_role;
revoke all on function private.canonical_quantity_per_standard_unit(text)
  from public, anon, authenticated, service_role;

comment on function private.canonical_unit_for_standard_unit(text) is
  'Locale-pinned standard-unit → canonical dimension (g/ml/each). COLLATE "C" lower/trim. MISE-005D.';
comment on function private.canonical_quantity_per_standard_unit(text) is
  'Locale-pinned standard-unit → canonical quantity factor. COLLATE "C" lower/trim. MISE-005D.';
