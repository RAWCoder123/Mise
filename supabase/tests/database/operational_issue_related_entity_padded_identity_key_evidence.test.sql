create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' operational_issue_related_entity_padded_identity_key_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(15);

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
  ('f2111111-1111-4111-8111-11111111111f', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-operational-issue-related-entity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('f2000000-0000-4000-8000-00000000000f', 'Padded Operational Issue Related Entity Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('f2000000-0000-4000-8000-00000000000f', 'f2111111-1111-4111-8111-11111111111f', 'manager', 'active');

select has_function(
  'private',
  'enforce_operational_issue_related_entity_padded_identity_key_evidence',
  'padded operational issue related-entity identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_issues (
      restaurant_id, category, severity, title, explanation, evidence,
      first_detected_at, last_detected_at, status, related_entity_type,
      related_entity_id, dedupe_key
    ) values (
      'f2000000-0000-4000-8000-00000000000f',
      'inventory', 'warning', 'Padded related entity id fixture', 'Evidence only.',
      '[]'::jsonb, now(), now(), 'open', 'inventory_item',
      '  f2000000-0000-4000-8000-000000000011  ',
      'inventory-risk:related-padded-1'
    )
  $sql$),
  'Operational issue related entity id must be unpadded',
  'direct insert rejects padded related_entity_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_issues (
      restaurant_id, category, severity, title, explanation, evidence,
      first_detected_at, last_detected_at, status, related_entity_type,
      related_entity_id, dedupe_key
    ) values (
      'f2000000-0000-4000-8000-00000000000f',
      'inventory', 'warning', 'Tab-padded related entity id fixture', 'Evidence only.',
      '[]'::jsonb, now(), now(), 'open', 'inventory_item',
      E'\tf2000000-0000-4000-8000-000000000012\n',
      'inventory-risk:related-padded-tab-1'
    )
  $sql$),
  'Operational issue related entity id must be unpadded',
  'direct insert rejects tab/newline-padded related_entity_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_issues (
      restaurant_id, category, severity, title, explanation, evidence,
      first_detected_at, last_detected_at, status, related_entity_type,
      related_entity_id, dedupe_key
    ) values (
      'f2000000-0000-4000-8000-00000000000f',
      'inventory', 'warning', 'Trimmed related entity id fixture', 'Evidence only.',
      '[]'::jsonb, now(), now(), 'open', 'inventory_item',
      'f2000000-0000-4000-8000-000000000013',
      'inventory-risk:related-trimmed-1'
    )
  $sql$),
  null,
  'direct insert accepts trimmed related_entity_id'
);

select is(
  (select related_entity_id from public.operational_issues
    where dedupe_key = 'inventory-risk:related-trimmed-1'),
  'f2000000-0000-4000-8000-000000000013',
  'trimmed related_entity_id is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_issues (
      restaurant_id, category, severity, title, explanation, evidence,
      first_detected_at, last_detected_at, status, related_entity_type,
      related_entity_id, dedupe_key
    ) values (
      'f2000000-0000-4000-8000-00000000000f',
      'inventory', 'warning', 'Null related entity id fixture', 'Evidence only.',
      '[]'::jsonb, now(), now(), 'open', 'inventory_item',
      null,
      'inventory-risk:related-null-1'
    )
  $sql$),
  null,
  'direct insert accepts null related_entity_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_issues (
      restaurant_id, category, severity, title, explanation, evidence,
      first_detected_at, last_detected_at, status, related_entity_type,
      related_entity_id, dedupe_key
    ) values (
      'f2000000-0000-4000-8000-00000000000f',
      'inventory', 'warning', 'Padded twin related entity id fixture', 'Evidence only.',
      '[]'::jsonb, now(), now(), 'open', 'inventory_item',
      '  f2000000-0000-4000-8000-000000000013  ',
      'inventory-risk:related-padded-twin-1'
    )
  $sql$),
  'Operational issue related entity id must be unpadded',
  'padded twin of an existing trimmed related_entity_id is rejected by shape'
);

select is(
  (select count(*)::integer from public.operational_issues
    where restaurant_id = 'f2000000-0000-4000-8000-00000000000f'
      and btrim(coalesce(related_entity_id, '')) = 'f2000000-0000-4000-8000-000000000013'),
  1,
  'only the trimmed related_entity_id exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_issues (
      restaurant_id, category, severity, title, explanation, evidence,
      first_detected_at, last_detected_at, status, related_entity_type,
      related_entity_id, dedupe_key
    ) values (
      'f2000000-0000-4000-8000-00000000000f',
      'inventory', 'warning', 'Whitespace-only related entity id fixture', 'Evidence only.',
      '[]'::jsonb, now(), now(), 'open', 'inventory_item',
      '   ',
      'inventory-risk:related-whitespace-1'
    )
  $sql$),
  'Operational issue related entity id must be unpadded',
  'direct insert rejects whitespace-only related_entity_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_issues (
      restaurant_id, category, severity, title, explanation, evidence,
      first_detected_at, last_detected_at, status, related_entity_type,
      related_entity_id, dedupe_key
    ) values (
      'f2000000-0000-4000-8000-00000000000f',
      'inventory', 'warning', 'Padded related entity type fixture', 'Evidence only.',
      '[]'::jsonb, now(), now(), 'open', '  inventory_item  ',
      'f2000000-0000-4000-8000-000000000021',
      'inventory-risk:related-type-padded-1'
    )
  $sql$),
  'Operational issue related entity type must be unpadded',
  'direct insert rejects padded related_entity_type'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_issues (
      restaurant_id, category, severity, title, explanation, evidence,
      first_detected_at, last_detected_at, status, related_entity_type,
      related_entity_id, dedupe_key
    ) values (
      'f2000000-0000-4000-8000-00000000000f',
      'inventory', 'warning', 'Tab-padded related entity type fixture', 'Evidence only.',
      '[]'::jsonb, now(), now(), 'open', E'\tinventory_item\n',
      'f2000000-0000-4000-8000-000000000022',
      'inventory-risk:related-type-padded-tab-1'
    )
  $sql$),
  'Operational issue related entity type must be unpadded',
  'direct insert rejects tab/newline-padded related_entity_type'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_issues (
      restaurant_id, category, severity, title, explanation, evidence,
      first_detected_at, last_detected_at, status, related_entity_type,
      related_entity_id, dedupe_key
    ) values (
      'f2000000-0000-4000-8000-00000000000f',
      'inventory', 'warning', 'Trimmed related entity type fixture', 'Evidence only.',
      '[]'::jsonb, now(), now(), 'open', 'inventory_item',
      'f2000000-0000-4000-8000-000000000023',
      'inventory-risk:related-type-trimmed-1'
    )
  $sql$),
  null,
  'direct insert accepts trimmed related_entity_type'
);

select is(
  (select related_entity_type from public.operational_issues
    where dedupe_key = 'inventory-risk:related-type-trimmed-1'),
  'inventory_item',
  'trimmed related_entity_type is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_issues (
      restaurant_id, category, severity, title, explanation, evidence,
      first_detected_at, last_detected_at, status, related_entity_type,
      related_entity_id, dedupe_key
    ) values (
      'f2000000-0000-4000-8000-00000000000f',
      'inventory', 'warning', 'Null related entity type fixture', 'Evidence only.',
      '[]'::jsonb, now(), now(), 'open', null,
      'f2000000-0000-4000-8000-000000000024',
      'inventory-risk:related-type-null-1'
    )
  $sql$),
  null,
  'direct insert accepts null related_entity_type'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_issues (
      restaurant_id, category, severity, title, explanation, evidence,
      first_detected_at, last_detected_at, status, related_entity_type,
      related_entity_id, dedupe_key
    ) values (
      'f2000000-0000-4000-8000-00000000000f',
      'inventory', 'warning', 'Whitespace-only related entity type fixture', 'Evidence only.',
      '[]'::jsonb, now(), now(), 'open', '   ',
      'f2000000-0000-4000-8000-000000000025',
      'inventory-risk:related-type-whitespace-1'
    )
  $sql$),
  'Operational issue related entity type must be unpadded',
  'direct insert rejects whitespace-only related_entity_type'
);

select * from finish();
rollback;
