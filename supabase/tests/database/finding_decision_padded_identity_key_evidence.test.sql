create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' finding_decision_padded_identity_key_evidence.test.sql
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
   'authenticated', 'authenticated', 'padded-finding-identity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('f0000000-0000-4000-8000-00000000000a', 'Padded Finding Identity Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('f0000000-0000-4000-8000-00000000000a', 'f1111111-1111-4111-8111-11111111111a', 'manager', 'active');

select has_function(
  'private',
  'enforce_finding_decision_padded_identity_key_evidence',
  'padded finding decision identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_finding_decisions (
      restaurant_id, finding_id, policy_version, decision_type,
      finding_generated_at, finding_category, severity, confidence_score,
      evidence, original_recommended_action, client_event_id, idempotency_key,
      actor_user_id
    ) values (
      'f0000000-0000-4000-8000-00000000000a',
      'finding:inventory:padded-client',
      'beta-findings-v1',
      'approved',
      now(),
      'inventory',
      'warning',
      0.8,
      jsonb_build_array(jsonb_build_object(
        'type', 'inventory_item',
        'id', 'item:padded-client',
        'observedAt', now(),
        'summary', 'Padded client fixture'
      )),
      'Order 20 lb onions.',
      '  client-padded-finding-1  ',
      'finding-decision:client-padded-finding-1',
      'f1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  'Finding decision client event id must be non-blank and unpadded',
  'direct insert rejects padded client_event_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_finding_decisions (
      restaurant_id, finding_id, policy_version, decision_type,
      finding_generated_at, finding_category, severity, confidence_score,
      evidence, original_recommended_action, client_event_id, idempotency_key,
      actor_user_id
    ) values (
      'f0000000-0000-4000-8000-00000000000a',
      'finding:inventory:padded-idem',
      'beta-findings-v1',
      'approved',
      now(),
      'inventory',
      'warning',
      0.8,
      jsonb_build_array(jsonb_build_object(
        'type', 'inventory_item',
        'id', 'item:padded-idem',
        'observedAt', now(),
        'summary', 'Padded idempotency fixture'
      )),
      'Order 20 lb onions.',
      'client-padded-idem-1',
      '  finding-decision:client-padded-idem-1  ',
      'f1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  'Finding decision idempotency key must be non-blank and unpadded',
  'direct insert rejects padded idempotency_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.operational_finding_decisions (
      restaurant_id, finding_id, policy_version, decision_type,
      finding_generated_at, finding_category, severity, confidence_score,
      evidence, original_recommended_action, client_event_id, idempotency_key,
      actor_user_id
    ) values (
      'f0000000-0000-4000-8000-00000000000a',
      'finding:inventory:padded-tab',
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
        'summary', 'Tab-padded client fixture'
      )),
      'Order 20 lb onions.',
      E'\tclient-padded-tab-1\n',
      'finding-decision:client-padded-tab-1',
      'f1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  'Finding decision client event id must be non-blank and unpadded',
  'direct insert rejects tab/newline-padded client_event_id'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', 'f1111111-1111-4111-8111-11111111111a', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select is(
  pg_temp.error_of($sql$
    select public.record_operational_finding_decision(
      'f0000000-0000-4000-8000-00000000000a',
      'finding:inventory:padded-rpc',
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
      '  client-padded-rpc-1  ',
      '  finding-decision:client-padded-rpc-1  '
    )
  $sql$),
  null,
  'RPC padded identity keys still trim and record'
);

select is(
  (select client_event_id from public.operational_finding_decisions
    where client_event_id = 'client-padded-rpc-1'),
  'client-padded-rpc-1',
  'RPC padded client_event_id stores the trimmed identity'
);

select is(
  (select idempotency_key from public.operational_finding_decisions
    where client_event_id = 'client-padded-rpc-1'),
  'finding-decision:client-padded-rpc-1',
  'RPC padded idempotency_key stores the trimmed identity'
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
      'f0000000-0000-4000-8000-00000000000a',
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
        'summary', 'Trimmed direct fixture'
      )),
      'Order 20 lb onions.',
      'client-padded-ok-1',
      'finding-decision:client-padded-ok-1',
      'f1111111-1111-4111-8111-11111111111a'
    )
  $sql$),
  null,
  'direct insert accepts trimmed identity keys'
);

select is(
  (select client_event_id from public.operational_finding_decisions
    where client_event_id = 'client-padded-ok-1'),
  'client-padded-ok-1',
  'trimmed client_event_id is stored unchanged'
);

select is(
  (select idempotency_key from public.operational_finding_decisions
    where client_event_id = 'client-padded-ok-1'),
  'finding-decision:client-padded-ok-1',
  'trimmed idempotency_key is stored unchanged'
);

select * from finish();
rollback;
