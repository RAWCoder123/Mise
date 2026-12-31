create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' restaurant_memory_padded_identity_key_evidence.test.sql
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
  ('c1111111-1111-4111-8111-11111111111c', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-memory-identity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('c0000000-0000-4000-8000-00000000000c', 'Padded Memory Identity Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('c0000000-0000-4000-8000-00000000000c', 'c1111111-1111-4111-8111-11111111111c', 'manager', 'active');

select has_function(
  'private',
  'enforce_restaurant_memory_padded_identity_key_evidence',
  'padded restaurant memory identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source,
      affects_recommendations, affects_automation, status, dedupe_key
    ) values (
      'c0000000-0000-4000-8000-00000000000c',
      'supplier_reliability',
      'Evidence Produce usually arrives before 9 AM.',
      '[]'::jsonb, 0.5, now(), now(), 'supplier', 'measured_outcome',
      true, false, 'active',
      '  supplier-delivery-outcome:evidence produce  '
    )
  $sql$),
  'Restaurant memory dedupe key must be non-blank and unpadded',
  'direct insert rejects padded dedupe_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source,
      affects_recommendations, affects_automation, status, dedupe_key
    ) values (
      'c0000000-0000-4000-8000-00000000000c',
      'supplier_reliability',
      'Evidence Produce usually arrives before 9 AM.',
      '[]'::jsonb, 0.5, now(), now(), 'supplier', 'measured_outcome',
      true, false, 'active',
      E'\tsupplier-delivery-outcome:evidence produce\n'
    )
  $sql$),
  'Restaurant memory dedupe key must be non-blank and unpadded',
  'direct insert rejects tab/newline-padded dedupe_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source,
      affects_recommendations, affects_automation, status, dedupe_key
    ) values (
      'c0000000-0000-4000-8000-00000000000c',
      'supplier_reliability',
      'Evidence Produce usually arrives before 9 AM.',
      '[]'::jsonb, 0.5, now(), now(), 'supplier', 'measured_outcome',
      true, false, 'active',
      'supplier-delivery-outcome:evidence produce'
    )
  $sql$),
  null,
  'direct insert accepts trimmed identity keys with mid-string spaces'
);

select is(
  (select dedupe_key from public.restaurant_memories
    where dedupe_key = 'supplier-delivery-outcome:evidence produce'),
  'supplier-delivery-outcome:evidence produce',
  'trimmed dedupe_key is stored unchanged'
);

select is(
  (select memory_type from public.restaurant_memories
    where dedupe_key = 'supplier-delivery-outcome:evidence produce'),
  'supplier_reliability',
  'trimmed identity row retains memory_type'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source,
      affects_recommendations, affects_automation, status, dedupe_key
    ) values (
      'c0000000-0000-4000-8000-00000000000c',
      'supplier_reliability',
      'Evidence Produce usually arrives before 9 AM.',
      '[]'::jsonb, 0.5, now(), now(), 'supplier', 'measured_outcome',
      true, false, 'active',
      '  supplier-delivery-outcome:evidence produce  '
    )
  $sql$),
  'Restaurant memory dedupe key must be non-blank and unpadded',
  'padded twin of an existing trimmed key is rejected by shape, not uniqueness'
);

select is(
  (select count(*)::integer from public.restaurant_memories
    where restaurant_id = 'c0000000-0000-4000-8000-00000000000c'
      and btrim(dedupe_key) = 'supplier-delivery-outcome:evidence produce'),
  1,
  'only the trimmed identity exists after padded twin is rejected'
);

select * from finish();
rollback;
