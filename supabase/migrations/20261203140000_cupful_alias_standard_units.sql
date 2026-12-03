-- Admit Cambridge/Oxford-labeled cupful amount spellings as verified cup ml standards.
-- Culinary tip 20261202170000 already admits cup / cups → ml @ 236.5882365.
-- Cambridge Dictionary defines cupful as the amount a cup holds (amount-word
-- form of cup). Oxford records the plural cupfuls and the older cupsful.
-- Those amount-word spellings still stayed draft/unknown and blocked
-- receive/count/waste/recipe depletion when recipes or invoices used cupful.
--
-- These labels convert to ml at the fixed US cup factor (236.5882365), matching
-- cup / cups.
--
-- Introduces / refreshes private.normalize_standard_unit_key (same shape as
-- punctuated tip 20261202190000 through gramme tip 20261203130000)
-- and routes both canonical helpers through it. Adds the cupful arms:
--   cupful / cupfuls / cupsful → ml @ 236.5882365
-- Retains MISE-005D COLLATE "C" pinning on every lower/trim so LC_CTYPE cannot
-- change which ASCII storage labels resolve (soft additive with #1468; merge
-- after #1468 so this later replace cannot wipe the locale pin).
-- Retains culinary volume / British litre vocabulary from 20261202170000,
-- count-unit each aliases from 20261202180000, compact fluid-ounce arms from
-- 20261202200000, common mass aliases from 20261202210000, tablespoon shorts
-- from 20261202220000, cubic-centimeter aliases from 20261202230000,
-- milligram aliases from 20261202300000, teaspoon shorts from 20261202310000,
-- European cl/dl from 20261203020000, hectoliter from 20261203030000,
-- pint/quart abbreviations from 20261203040000, mgs/ozs/lt/ltr from
-- 20261203050000, ct/cnt/dozen counting abbreviations from 20261203060000,
-- tablespoon tbspn from 20261203070000, tablespoonful / tbsps from
-- 20261203080000, teaspoonful / tsps from 20261203090000, British
-- milligramme spellings from 20261203100000, British kilogramme spellings
-- from 20261203110000, tonne / metric ton spellings from 20261203120000,
-- and British gramme spellings from 20261203130000
-- so this later replace cannot wipe those tips if they land first.
-- Pack/unknown units remain draft.
-- Client parity: services/domain/operationalMapping.ts DIRECT_UNITS and
-- services/domain/inventoryUnits.ts (cupful forms → cup identity).

create or replace function private.normalize_standard_unit_key(p_unit text)
returns text
language sql
immutable
security invoker
set search_path = ''
as $$
  select nullif(
    pg_catalog.lower(
      pg_catalog.btrim(
        regexp_replace(
          replace(coalesce(p_unit, ''), '.', ''),
          '\s+',
          ' ',
          'g'
        ) collate "C"
      ) collate "C"
    ) collate "C",
    ''
  );
$$;

create or replace function private.canonical_unit_for_standard_unit(p_unit text)
returns text
language sql
immutable
security invoker
set search_path = ''
as $$
  select case private.normalize_standard_unit_key(p_unit)
    when 'g' then 'g'
    when 'gram' then 'g'
    when 'grams' then 'g'
    when 'gramme' then 'g'
    when 'grammes' then 'g'
    when 'gm' then 'g'
    when 'gr' then 'g'
    when 'mg' then 'g'
    when 'milligram' then 'g'
    when 'milligrams' then 'g'
    when 'milligramme' then 'g'
    when 'milligrammes' then 'g'
    when 'mgs' then 'g'
    when 'kg' then 'g'
    when 'kgs' then 'g'
    when 'kilogram' then 'g'
    when 'kilograms' then 'g'
    when 'kilogramme' then 'g'
    when 'kilogrammes' then 'g'
    when 'kilo' then 'g'
    when 'kilos' then 'g'
    when 'tonne' then 'g'
    when 'tonnes' then 'g'
    when 'metric ton' then 'g'
    when 'metric tons' then 'g'
    when 'metric tonne' then 'g'
    when 'metric tonnes' then 'g'
    when 'oz' then 'g'
    when 'ounce' then 'g'
    when 'ounces' then 'g'
    when 'ozs' then 'g'
    when 'lb' then 'g'
    when 'lbs' then 'g'
    when 'pound' then 'g'
    when 'pounds' then 'g'
    when 'ml' then 'ml'
    when 'milliliter' then 'ml'
    when 'milliliters' then 'ml'
    when 'millilitre' then 'ml'
    when 'millilitres' then 'ml'
    when 'cc' then 'ml'
    when 'cm3' then 'ml'
    when 'cl' then 'ml'
    when 'centiliter' then 'ml'
    when 'centiliters' then 'ml'
    when 'centilitre' then 'ml'
    when 'centilitres' then 'ml'
    when 'dl' then 'ml'
    when 'deciliter' then 'ml'
    when 'deciliters' then 'ml'
    when 'decilitre' then 'ml'
    when 'decilitres' then 'ml'
    when 'hl' then 'ml'
    when 'hectoliter' then 'ml'
    when 'hectoliters' then 'ml'
    when 'hectolitre' then 'ml'
    when 'hectolitres' then 'ml'
    when 'l' then 'ml'
    when 'liter' then 'ml'
    when 'liters' then 'ml'
    when 'litre' then 'ml'
    when 'litres' then 'ml'
    when 'lt' then 'ml'
    when 'ltr' then 'ml'
    when 'tsp' then 'ml'
    when 'teaspoon' then 'ml'
    when 'teaspoons' then 'ml'
    when 'ts' then 'ml'
    when 'tspn' then 'ml'
    when 'tsps' then 'ml'
    when 'teaspoonful' then 'ml'
    when 'teaspoonfuls' then 'ml'
    when 'teaspoonsful' then 'ml'
    when 'tbsp' then 'ml'
    when 'tablespoon' then 'ml'
    when 'tablespoons' then 'ml'
    when 'tbs' then 'ml'
    when 'tbl' then 'ml'
    when 'tbspn' then 'ml'
    when 'tbsps' then 'ml'
    when 'tablespoonful' then 'ml'
    when 'tablespoonfuls' then 'ml'
    when 'tablespoonsful' then 'ml'
    when 'fl oz' then 'ml'
    when 'floz' then 'ml'
    when 'flozs' then 'ml'
    when 'fl ozs' then 'ml'
    when 'fluid ounce' then 'ml'
    when 'fluid ounces' then 'ml'
    when 'fluid oz' then 'ml'
    when 'fluidounce' then 'ml'
    when 'fluidounces' then 'ml'
    when 'cup' then 'ml'
    when 'cups' then 'ml'
    when 'cupful' then 'ml'
    when 'cupfuls' then 'ml'
    when 'cupsful' then 'ml'
    when 'pint' then 'ml'
    when 'pints' then 'ml'
    when 'pt' then 'ml'
    when 'pts' then 'ml'
    when 'quart' then 'ml'
    when 'quarts' then 'ml'
    when 'qt' then 'ml'
    when 'qts' then 'ml'
    when 'gallon' then 'ml'
    when 'gallons' then 'ml'
    when 'gal' then 'ml'
    when 'gals' then 'ml'
    when 'each' then 'each'
    when 'ea' then 'each'
    when 'count' then 'each'
    when 'unit' then 'each'
    when 'units' then 'each'
    when 'piece' then 'each'
    when 'pieces' then 'each'
    when 'pc' then 'each'
    when 'pcs' then 'each'
    when 'ct' then 'each'
    when 'cnt' then 'each'
    when 'dozen' then 'each'
    when 'doz' then 'each'
    when 'dz' then 'each'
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
  select case private.normalize_standard_unit_key(p_unit)
    when 'g' then 1
    when 'gram' then 1
    when 'grams' then 1
    when 'gramme' then 1
    when 'grammes' then 1
    when 'gm' then 1
    when 'gr' then 1
    when 'mg' then 0.001
    when 'milligram' then 0.001
    when 'milligrams' then 0.001
    when 'milligramme' then 0.001
    when 'milligrammes' then 0.001
    when 'mgs' then 0.001
    when 'kg' then 1000
    when 'kgs' then 1000
    when 'kilogram' then 1000
    when 'kilograms' then 1000
    when 'kilogramme' then 1000
    when 'kilogrammes' then 1000
    when 'kilo' then 1000
    when 'kilos' then 1000
    when 'tonne' then 1000000
    when 'tonnes' then 1000000
    when 'metric ton' then 1000000
    when 'metric tons' then 1000000
    when 'metric tonne' then 1000000
    when 'metric tonnes' then 1000000
    when 'oz' then 28.349523125
    when 'ounce' then 28.349523125
    when 'ounces' then 28.349523125
    when 'ozs' then 28.349523125
    when 'lb' then 453.59237
    when 'lbs' then 453.59237
    when 'pound' then 453.59237
    when 'pounds' then 453.59237
    when 'ml' then 1
    when 'milliliter' then 1
    when 'milliliters' then 1
    when 'millilitre' then 1
    when 'millilitres' then 1
    when 'cc' then 1
    when 'cm3' then 1
    when 'cl' then 10
    when 'centiliter' then 10
    when 'centiliters' then 10
    when 'centilitre' then 10
    when 'centilitres' then 10
    when 'dl' then 100
    when 'deciliter' then 100
    when 'deciliters' then 100
    when 'decilitre' then 100
    when 'decilitres' then 100
    when 'hl' then 100000
    when 'hectoliter' then 100000
    when 'hectoliters' then 100000
    when 'hectolitre' then 100000
    when 'hectolitres' then 100000
    when 'l' then 1000
    when 'liter' then 1000
    when 'liters' then 1000
    when 'litre' then 1000
    when 'litres' then 1000
    when 'lt' then 1000
    when 'ltr' then 1000
    when 'tsp' then 4.92892159375
    when 'teaspoon' then 4.92892159375
    when 'teaspoons' then 4.92892159375
    when 'ts' then 4.92892159375
    when 'tspn' then 4.92892159375
    when 'tsps' then 4.92892159375
    when 'teaspoonful' then 4.92892159375
    when 'teaspoonfuls' then 4.92892159375
    when 'teaspoonsful' then 4.92892159375
    when 'tbsp' then 14.78676478125
    when 'tablespoon' then 14.78676478125
    when 'tablespoons' then 14.78676478125
    when 'tbs' then 14.78676478125
    when 'tbl' then 14.78676478125
    when 'tbspn' then 14.78676478125
    when 'tbsps' then 14.78676478125
    when 'tablespoonful' then 14.78676478125
    when 'tablespoonfuls' then 14.78676478125
    when 'tablespoonsful' then 14.78676478125
    when 'fl oz' then 29.5735295625
    when 'floz' then 29.5735295625
    when 'flozs' then 29.5735295625
    when 'fl ozs' then 29.5735295625
    when 'fluid ounce' then 29.5735295625
    when 'fluid ounces' then 29.5735295625
    when 'fluid oz' then 29.5735295625
    when 'fluidounce' then 29.5735295625
    when 'fluidounces' then 29.5735295625
    when 'cup' then 236.5882365
    when 'cups' then 236.5882365
    when 'cupful' then 236.5882365
    when 'cupfuls' then 236.5882365
    when 'cupsful' then 236.5882365
    when 'pint' then 473.176473
    when 'pints' then 473.176473
    when 'pt' then 473.176473
    when 'pts' then 473.176473
    when 'quart' then 946.352946
    when 'quarts' then 946.352946
    when 'qt' then 946.352946
    when 'qts' then 946.352946
    when 'gallon' then 3785.411784
    when 'gallons' then 3785.411784
    when 'gal' then 3785.411784
    when 'gals' then 3785.411784
    when 'each' then 1
    when 'ea' then 1
    when 'count' then 1
    when 'unit' then 1
    when 'units' then 1
    when 'piece' then 1
    when 'pieces' then 1
    when 'pc' then 1
    when 'pcs' then 1
    when 'ct' then 1
    when 'cnt' then 1
    when 'dozen' then 12
    when 'doz' then 12
    when 'dz' then 12
    else null
  end
$$;

revoke all on function private.normalize_standard_unit_key(text)
  from public, anon, authenticated, service_role;
revoke all on function private.canonical_unit_for_standard_unit(text)
  from public, anon, authenticated, service_role;
revoke all on function private.canonical_quantity_per_standard_unit(text)
  from public, anon, authenticated, service_role;

-- Promote previously draft items whose purchase unit is cupful /
-- cupfuls / cupsful (or retained culinary / count / compact fluid-ounce /
-- mass-alias / tablespoon-short / cubic-centimeter / milligram /
-- teaspoon-short / European cl/dl / hectoliter / pint-quart /
-- mgs-ozs-lt-ltr / ct-cnt-dozen / tablespoon-tbspn /
-- tablespoonful-tbsps / teaspoonful-tsps / milligramme /
-- kilogramme / tonne / metric-ton / gramme standards).
-- Verified pack or manager-set conversions stay untouched.
update public.inventory_items item
set
  canonical_unit = inferred.canonical_unit,
  canonical_quantity_per_unit = inferred.canonical_quantity_per_unit,
  canonical_unit_verification_status = 'verified',
  canonical_unit_verified_at = coalesce(item.canonical_unit_verified_at, now()),
  canonical_unit_verified_by = item.canonical_unit_verified_by
from (
  select
    candidate.id,
    private.canonical_unit_for_standard_unit(candidate.unit) as canonical_unit,
    private.canonical_quantity_per_standard_unit(candidate.unit) as canonical_quantity_per_unit
  from public.inventory_items candidate
) inferred
where item.id = inferred.id
  and inferred.canonical_unit is not null
  and inferred.canonical_quantity_per_unit is not null
  and (
    item.canonical_unit_verification_status is distinct from 'verified'
    or item.canonical_unit is null
    or item.canonical_quantity_per_unit is null
  );
