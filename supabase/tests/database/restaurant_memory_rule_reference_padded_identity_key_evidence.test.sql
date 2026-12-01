create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' restaurant_memory_rule_reference_padded_identity_key_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(11);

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
   'authenticated', 'authenticated', 'padded-memory-rule-ref-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('d0000000-0000-4000-8000-00000000000a', 'Padded Memory Rule Ref Kitchen A', 'Cafe', 'UTC'),
  ('d0000000-0000-4000-8000-00000000000b', 'Padded Memory Rule Ref Kitchen B', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('d0000000-0000-4000-8000-00000000000a', 'd1111111-1111-4111-8111-11111111111d', 'manager', 'active'),
  ('d0000000-0000-4000-8000-00000000000b', 'd1111111-1111-4111-8111-11111111111d', 'manager', 'active');

select has_function(
  'private',
  'enforce_restaurant_memory_rule_reference_padded_identity_key_evidence',
  'padded restaurant memory rule_reference identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source,
      affects_recommendations, affects_automation, status, dedupe_key,
      rule_reference
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'approval_preference',
      'Padded rule reference fixture.',
      '[]'::jsonb, 0.5, now(), now(), 'restaurant', 'measured_outcome',
      true, false, 'active',
      'memory:rule-padded-1',
      '  autonomy-rule:padded-1  '
    )
  $sql$),
  'Restaurant memory rule reference must be unpadded',
  'direct insert rejects padded rule_reference'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source,
      affects_recommendations, affects_automation, status, dedupe_key,
      rule_reference
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'approval_preference',
      'Tab-padded rule reference fixture.',
      '[]'::jsonb, 0.5, now(), now(), 'restaurant', 'measured_outcome',
      true, false, 'active',
      'memory:rule-padded-2',
      E'\tautonomy-rule:padded-2\n'
    )
  $sql$),
  'Restaurant memory rule reference must be unpadded',
  'direct insert rejects tab/newline-padded rule_reference'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source,
      affects_recommendations, affects_automation, status, dedupe_key,
      rule_reference
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'approval_preference',
      'Trimmed rule reference fixture.',
      '[]'::jsonb, 0.5, now(), now(), 'restaurant', 'measured_outcome',
      true, false, 'active',
      'memory:rule-trimmed-3',
      'autonomy-rule:trimmed-3'
    )
  $sql$),
  null,
  'direct insert accepts trimmed rule_reference'
);

select is(
  (select rule_reference from public.restaurant_memories
    where dedupe_key = 'memory:rule-trimmed-3'),
  'autonomy-rule:trimmed-3',
  'trimmed rule_reference is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source,
      affects_recommendations, affects_automation, status, dedupe_key,
      rule_reference
    ) values (
      'd0000000-0000-4000-8000-00000000000a',
      'approval_preference',
      'Null rule reference fixture.',
      '[]'::jsonb, 0.5, now(), now(), 'restaurant', 'measured_outcome',
      true, false, 'active',
      'memory:rule-null-4',
      null
    )
  $sql$),
  null,
  'direct insert accepts null rule_reference'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source,
      affects_recommendations, affects_automation, status, dedupe_key,
      rule_reference
    ) values (
      'd0000000-0000-4000-8000-00000000000b',
      'approval_preference',
      'Padded twin rule reference fixture.',
      '[]'::jsonb, 0.5, now(), now(), 'restaurant', 'measured_outcome',
      true, false, 'active',
      'memory:rule-padded-twin-5',
      '  autonomy-rule:trimmed-3  '
    )
  $sql$),
  'Restaurant memory rule reference must be unpadded',
  'padded twin of an existing trimmed rule_reference is rejected by shape'
);

select is(
  (select count(*)::integer from public.restaurant_memories
    where btrim(coalesce(rule_reference, '')) = 'autonomy-rule:trimmed-3'),
  1,
  'only the trimmed rule_reference exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_memories (
      restaurant_id, memory_type, statement, evidence, confidence,
      first_observed_at, last_updated_at, scope, source,
      affects_recommendations, affects_automation, status, dedupe_key,
      rule_reference
    ) values (
      'd0000000-0000-4000-8000-00000000000b',
      'approval_preference',
      'Whitespace-only rule reference fixture.',
      '[]'::jsonb, 0.5, now(), now(), 'restaurant', 'measured_outcome',
      true, false, 'active',
      'memory:rule-whitespace-6',
      '   '
    )
  $sql$),
  'Restaurant memory rule reference must be unpadded',
  'direct insert rejects whitespace-only rule_reference'
);

select is(
  pg_temp.error_of($sql$
    update public.restaurant_memories
    set rule_reference = '  autonomy-rule:update-padded  '
    where dedupe_key = 'memory:rule-null-4'
  $sql$),
  'Restaurant memory rule reference must be unpadded',
  'direct update rejects padded rule_reference'
);

select is(
  pg_temp.error_of($sql$
    update public.restaurant_memories
    set rule_reference = 'autonomy-rule:update-trimmed-4'
    where dedupe_key = 'memory:rule-null-4'
  $sql$),
  null,
  'direct update accepts trimmed rule_reference'
);

select * from finish();
rollback;
