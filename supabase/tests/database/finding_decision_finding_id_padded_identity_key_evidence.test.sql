create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' finding_decision_finding_id_padded_identity_key_evidence.test.sql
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
  ('d2111111-1111-4111-8111-11111111111d', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-finding-id-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('d2000000-0000-4000-8000-00000000000d', 'Padded Finding Id Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('d2000000-0000-4000-8000-00000000000d', 'd2111111-1111-4111-8111-11111111111d', 'manager', 'active');

select has_function(
  'private',
  'enforce_finding_decision_finding_id_padded_identity_key_evidence',
  'padded finding decision finding_id identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_finding_decisions (
      restaurant_id, finding_id, policy_version, decision_type,
      finding_generated_at, finding_category, severity, confidence_score,
      evidence, original_recommended_action, client_event_id, idempotency_key,
      actor_user_id
    ) values (
      'd2000000-0000-4000-8000-00000000000d',
      '  finding:inventory:padded-id  ',
      'beta-findings-v1',
      'approved',
      now(),
      'inventory',
      'warning',
      0.8,
      jsonb_build_array(jsonb_build_object(
        'type', 'inventory_item',
        'id', 'item:padded-id',
        'observedAt', now(),
        'summary', 'Padded finding id fixture'
      )),
      'Order 20 lb onions.',
      'client-padded-finding-id-1',
      'finding-decision:client-padded-finding-id-1',
      'd2111111-1111-4111-8111-11111111111d'
    )
  $sql$),
  'Finding decision finding id must be unpadded',
  'direct insert rejects padded finding_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_finding_decisions (
      restaurant_id, finding_id, policy_version, decision_type,
      finding_generated_at, finding_category, severity, confidence_score,
      evidence, original_recommended_action, client_event_id, idempotency_key,
      actor_user_id
    ) values (
      'd2000000-0000-4000-8000-00000000000d',
      E'\tfinding:inventory:padded-tab\n',
      'beta-findings-v1',
      'approved',
      now(),
      'inventory',
      'warning',
      0.8,
      jsonb_build_array(jsonb_build_object(
        'type', 'inventory_item',
        'id', 'item:padded-tab',
        'observedAt', now(),
        'summary', 'Tab-padded finding id fixture'
      )),
      'Order 20 lb onions.',
      'client-padded-finding-id-tab-1',
      'finding-decision:client-padded-finding-id-tab-1',
      'd2111111-1111-4111-8111-11111111111d'
    )
  $sql$),
  'Finding decision finding id must be unpadded',
  'direct insert rejects tab/newline-padded finding_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_finding_decisions (
      restaurant_id, finding_id, policy_version, decision_type,
      finding_generated_at, finding_category, severity, confidence_score,
      evidence, original_recommended_action, client_event_id, idempotency_key,
      actor_user_id
    ) values (
      'd2000000-0000-4000-8000-00000000000d',
      'finding:inventory:padded-ok',
      'beta-findings-v1',
      'approved',
      now(),
      'inventory',
      'warning',
      0.8,
      jsonb_build_array(jsonb_build_object(
        'type', 'inventory_item',
        'id', 'item:padded-ok',
        'observedAt', now(),
        'summary', 'Trimmed finding id fixture'
      )),
      'Order 20 lb onions.',
      'client-padded-finding-id-ok-1',
      'finding-decision:client-padded-finding-id-ok-1',
      'd2111111-1111-4111-8111-11111111111d'
    )
  $sql$),
  null,
  'direct insert accepts trimmed finding_id'
);

select is(
  (select finding_id from public.operational_finding_decisions
    where client_event_id = 'client-padded-finding-id-ok-1'),
  'finding:inventory:padded-ok',
  'trimmed finding_id is stored unchanged'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'd2111111-1111-4111-8111-11111111111d', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is(
  pg_temp.error_of($sql$
    select public.record_operational_finding_decision(
      'd2000000-0000-4000-8000-00000000000d',
      '  finding:inventory:padded-rpc  ',
      'beta-findings-v1',
      'approved',
      now(),
      'inventory',
      'warning',
      0.8,
      jsonb_build_array(jsonb_build_object(
        'type', 'inventory_item',
        'id', 'item:padded-rpc',
        'observedAt', now(),
        'summary', 'RPC padded trim fixture'
      )),
      'Order 20 lb onions.',
      null,
      'client-padded-finding-id-rpc-1',
      'finding-decision:client-padded-finding-id-rpc-1'
    )
  $sql$),
  null,
  'RPC padded finding_id still trims and records'
);

select is(
  (select finding_id from public.operational_finding_decisions
    where client_event_id = 'client-padded-finding-id-rpc-1'),
  'finding:inventory:padded-rpc',
  'RPC padded finding_id stores the trimmed identity'
);

reset role;

select is(
  pg_temp.error_of($sql$
    insert into public.operational_finding_decisions (
      restaurant_id, finding_id, policy_version, decision_type,
      finding_generated_at, finding_category, severity, confidence_score,
      evidence, original_recommended_action, client_event_id, idempotency_key,
      actor_user_id
    ) values (
      'd2000000-0000-4000-8000-00000000000d',
      '  finding:inventory:padded-ok  ',
      'beta-findings-v1',
      'approved',
      now(),
      'inventory',
      'warning',
      0.8,
      jsonb_build_array(jsonb_build_object(
        'type', 'inventory_item',
        'id', 'item:padded-twin',
        'observedAt', now(),
        'summary', 'Padded twin fixture'
      )),
      'Order 20 lb onions.',
      'client-padded-finding-id-twin-1',
      'finding-decision:client-padded-finding-id-twin-1',
      'd2111111-1111-4111-8111-11111111111d'
    )
  $sql$),
  'Finding decision finding id must be unpadded',
  'padded twin of an existing trimmed finding_id is rejected by shape'
);

select is(
  (select count(*)::integer from public.operational_finding_decisions
    where btrim(finding_id) = 'finding:inventory:padded-ok'),
  1,
  'only the trimmed finding_id exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_finding_decisions (
      restaurant_id, finding_id, policy_version, decision_type,
      finding_generated_at, finding_category, severity, confidence_score,
      evidence, original_recommended_action, client_event_id, idempotency_key,
      actor_user_id
    ) values (
      'd2000000-0000-4000-8000-00000000000d',
      'finding:inventory:second-ok',
      'beta-findings-v1',
      'dismissed',
      now(),
      'inventory',
      'info',
      0.5,
      jsonb_build_array(jsonb_build_object(
        'type', 'inventory_item',
        'id', 'item:second-ok',
        'observedAt', now(),
        'summary', 'Second trimmed finding id fixture'
      )),
      'Review onions later.',
      'client-padded-finding-id-second-1',
      'finding-decision:client-padded-finding-id-second-1',
      'd2111111-1111-4111-8111-11111111111d'
    )
  $sql$),
  null,
  'direct insert accepts a second trimmed finding_id'
);

select is(
  (select finding_id from public.operational_finding_decisions
    where client_event_id = 'client-padded-finding-id-second-1'),
  'finding:inventory:second-ok',
  'second trimmed finding_id is stored unchanged'
);

select * from finish();
rollback;
