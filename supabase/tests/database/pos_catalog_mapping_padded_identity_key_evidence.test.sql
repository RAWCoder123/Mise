create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' pos_catalog_mapping_padded_identity_key_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(12);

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
  ('f1111111-1111-4111-8111-11111111111f', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-pos-catalog-mapping-identity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('f0000000-0000-4000-8000-00000000000f', 'Padded POS Catalog Mapping Identity Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('f0000000-0000-4000-8000-00000000000f', 'f1111111-1111-4111-8111-11111111111f', 'manager', 'active');

insert into public.pos_integrations (id, restaurant_id, provider, status) values
  ('f0000000-0000-4000-8000-00000000010f', 'f0000000-0000-4000-8000-00000000000f', 'square', 'connected');

insert into public.pos_locations (
  id, restaurant_id, pos_integration_id, external_location_id,
  display_name, timezone, status
) values (
  'f0000000-0000-4000-8000-00000000020f',
  'f0000000-0000-4000-8000-00000000000f',
  'f0000000-0000-4000-8000-00000000010f',
  'LXXXXPADDEDCATALOGLOC01',
  'Catalog Mapping Location',
  'UTC',
  'active'
);

insert into public.menu_items (id, restaurant_id, name, category, active) values
  ('f0000000-0000-4000-8000-00000000030f', 'f0000000-0000-4000-8000-00000000000f', 'Evidence Burger', 'Entree', true);

select has_function(
  'private',
  'enforce_pos_catalog_mapping_padded_identity_key_evidence',
  'padded POS catalog mapping identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      id, restaurant_id, pos_location_id, external_catalog_item_id,
      external_variation_id, external_name, menu_item_id,
      verification_status, confidence, effective_from
    ) values (
      'f0000000-0000-4000-8000-000000000401',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-00000000020f',
      '  IXXXXPADDEDITEM01  ',
      'VXXXXPADDEDVAR01',
      'Padded Item Reject',
      'f0000000-0000-4000-8000-00000000030f',
      'draft', 0.5, now()
    )
  $sql$),
  'POS catalog mapping external catalog item id must be non-blank and unpadded',
  'direct insert rejects padded external_catalog_item_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      id, restaurant_id, pos_location_id, external_catalog_item_id,
      external_variation_id, external_name, menu_item_id,
      verification_status, confidence, effective_from
    ) values (
      'f0000000-0000-4000-8000-000000000402',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-00000000020f',
      'IXXXXPADDEDITEM02',
      '  VXXXXPADDEDVAR02  ',
      'Padded Variation Reject',
      'f0000000-0000-4000-8000-00000000030f',
      'draft', 0.5, now()
    )
  $sql$),
  'POS catalog mapping external variation id must be unpadded',
  'direct insert rejects padded external_variation_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      id, restaurant_id, pos_location_id, external_catalog_item_id,
      external_variation_id, external_name, menu_item_id,
      verification_status, confidence, effective_from
    ) values (
      'f0000000-0000-4000-8000-000000000403',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-00000000020f',
      E'\tIXXXXPADDEDITEM03\n',
      'VXXXXPADDEDVAR03',
      'Tab Padded Item Reject',
      'f0000000-0000-4000-8000-00000000030f',
      'draft', 0.5, now()
    )
  $sql$),
  'POS catalog mapping external catalog item id must be non-blank and unpadded',
  'direct insert rejects tab/newline-padded external_catalog_item_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      id, restaurant_id, pos_location_id, external_catalog_item_id,
      external_variation_id, external_name, menu_item_id,
      verification_status, confidence, effective_from
    ) values (
      'f0000000-0000-4000-8000-000000000404',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-00000000020f',
      'IXXXXPADDEDITEM04',
      E'\tVXXXXPADDEDVAR04\n',
      'Tab Padded Variation Reject',
      'f0000000-0000-4000-8000-00000000030f',
      'draft', 0.5, now()
    )
  $sql$),
  'POS catalog mapping external variation id must be unpadded',
  'direct insert rejects tab/newline-padded external_variation_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      id, restaurant_id, pos_location_id, external_catalog_item_id,
      external_variation_id, external_name, menu_item_id,
      verification_status, confidence, effective_from
    ) values (
      'f0000000-0000-4000-8000-000000000405',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-00000000020f',
      'IXXXXPADDEDITEM05',
      'VXXXXPADDEDVAR05',
      'Trimmed Accept Mapping',
      'f0000000-0000-4000-8000-00000000030f',
      'draft', 0.5, now()
    )
  $sql$),
  null,
  'direct insert accepts trimmed identity keys'
);

select is(
  (select external_catalog_item_id from public.pos_catalog_item_mappings
    where id = 'f0000000-0000-4000-8000-000000000405'),
  'IXXXXPADDEDITEM05',
  'trimmed external_catalog_item_id is stored unchanged'
);

select is(
  (select external_variation_id from public.pos_catalog_item_mappings
    where id = 'f0000000-0000-4000-8000-000000000405'),
  'VXXXXPADDEDVAR05',
  'trimmed external_variation_id is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      id, restaurant_id, pos_location_id, external_catalog_item_id,
      external_variation_id, external_name, menu_item_id,
      verification_status, confidence, effective_from
    ) values (
      'f0000000-0000-4000-8000-000000000406',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-00000000020f',
      '  IXXXXPADDEDITEM05  ',
      'VXXXXPADDEDVAR05',
      'Padded Twin Mapping',
      'f0000000-0000-4000-8000-00000000030f',
      'draft', 0.5, now()
    )
  $sql$),
  'POS catalog mapping external catalog item id must be non-blank and unpadded',
  'padded twin of an existing trimmed key is rejected by shape, not uniqueness'
);

select is(
  (select count(*)::integer from public.pos_catalog_item_mappings
    where restaurant_id = 'f0000000-0000-4000-8000-00000000000f'
      and btrim(external_catalog_item_id) = 'IXXXXPADDEDITEM05'
      and btrim(external_variation_id) = 'VXXXXPADDEDVAR05'),
  1,
  'only the trimmed identity exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      id, restaurant_id, pos_location_id, external_catalog_item_id,
      external_variation_id, external_name, menu_item_id,
      verification_status, confidence, effective_from
    ) values (
      'f0000000-0000-4000-8000-000000000407',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-00000000020f',
      'IXXXXPADDEDITEM07',
      '',
      'Empty Variation Accept Mapping',
      'f0000000-0000-4000-8000-00000000030f',
      'draft', 0.5, now()
    )
  $sql$),
  null,
  'direct insert accepts empty external_variation_id as no-variation identity'
);

select is(
  pg_temp.error_of($sql$
    insert into public.pos_catalog_item_mappings (
      id, restaurant_id, pos_location_id, external_catalog_item_id,
      external_variation_id, external_name, menu_item_id,
      verification_status, confidence, effective_from
    ) values (
      'f0000000-0000-4000-8000-000000000408',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-00000000020f',
      'IXXXXPADDEDITEM08',
      '   ',
      'Whitespace Variation Reject Mapping',
      'f0000000-0000-4000-8000-00000000030f',
      'draft', 0.5, now()
    )
  $sql$),
  'POS catalog mapping external variation id must be unpadded',
  'direct insert rejects whitespace-only external_variation_id twin of empty'
);

select * from finish();
rollback;
