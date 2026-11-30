create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' operational_issue_padded_identity_key_evidence.test.sql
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
  ('d1111111-1111-4111-8111-11111111111d', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-operational-issue-identity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('d0000000-0000-4000-8000-00000000000d', 'Padded Operational Issue Identity Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('d0000000-0000-4000-8000-00000000000d', 'd1111111-1111-4111-8111-11111111111d', 'manager', 'active');

select has_function(
  'private',
  'enforce_operational_issue_padded_identity_key_evidence',
  'padded operational issue identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_issues (
      restaurant_id, category, severity, title, explanation, evidence,
      first_detected_at, last_detected_at, status, related_entity_type,
      related_entity_id, dedupe_key
    ) values (
      'd0000000-0000-4000-8000-00000000000d',
      'inventory', 'warning', 'Padded inventory risk', 'Evidence only.',
      '[]'::jsonb, now(), now(), 'open', 'inventory_item',
      'd0000000-0000-4000-8000-000000000011',
      '  inventory-risk:d0000000-0000-4000-8000-000000000011  '
    )
  $sql$),
  'Operational issue dedupe key must be non-blank and unpadded',
  'direct insert rejects padded dedupe_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_issues (
      restaurant_id, category, severity, title, explanation, evidence,
      first_detected_at, last_detected_at, status, related_entity_type,
      related_entity_id, dedupe_key
    ) values (
      'd0000000-0000-4000-8000-00000000000d',
      'inventory', 'warning', 'Padded inventory risk', 'Evidence only.',
      '[]'::jsonb, now(), now(), 'open', 'inventory_item',
      'd0000000-0000-4000-8000-000000000012',
      E'\tinventory-risk:d0000000-0000-4000-8000-000000000012\n'
    )
  $sql$),
  'Operational issue dedupe key must be non-blank and unpadded',
  'direct insert rejects tab/newline-padded dedupe_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_issues (
      restaurant_id, category, severity, title, explanation, evidence,
      first_detected_at, last_detected_at, status, related_entity_type,
      related_entity_id, dedupe_key
    ) values (
      'd0000000-0000-4000-8000-00000000000d',
      'inventory', 'warning', 'Trimmed inventory risk', 'Evidence only.',
      '[]'::jsonb, now(), now(), 'open', 'inventory_item',
      'd0000000-0000-4000-8000-000000000013',
      'inventory-risk:d0000000-0000-4000-8000-000000000013'
    )
  $sql$),
  null,
  'direct insert accepts trimmed identity keys'
);

select is(
  (select dedupe_key from public.operational_issues
    where dedupe_key = 'inventory-risk:d0000000-0000-4000-8000-000000000013'),
  'inventory-risk:d0000000-0000-4000-8000-000000000013',
  'trimmed dedupe_key is stored unchanged'
);

select is(
  (select title from public.operational_issues
    where dedupe_key = 'inventory-risk:d0000000-0000-4000-8000-000000000013'),
  'Trimmed inventory risk',
  'trimmed identity row retains operator-facing title'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_issues (
      restaurant_id, category, severity, title, explanation, evidence,
      first_detected_at, last_detected_at, status, related_entity_type,
      related_entity_id, dedupe_key
    ) values (
      'd0000000-0000-4000-8000-00000000000d',
      'inventory', 'warning', 'Padded twin risk', 'Evidence only.',
      '[]'::jsonb, now(), now(), 'open', 'inventory_item',
      'd0000000-0000-4000-8000-000000000013',
      '  inventory-risk:d0000000-0000-4000-8000-000000000013  '
    )
  $sql$),
  'Operational issue dedupe key must be non-blank and unpadded',
  'padded twin of an existing trimmed key is rejected by shape, not uniqueness'
);

select is(
  (select count(*)::integer from public.operational_issues
    where restaurant_id = 'd0000000-0000-4000-8000-00000000000d'
      and btrim(dedupe_key) = 'inventory-risk:d0000000-0000-4000-8000-000000000013'),
  1,
  'only the trimmed identity exists after padded twin is rejected'
);

select * from finish();
rollback;
