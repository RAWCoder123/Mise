create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' action_outcome_padded_identity_key_evidence.test.sql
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
  ('b1111111-1111-4111-8111-11111111111b', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-action-outcome-identity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('b0000000-0000-4000-8000-00000000000b', 'Padded Action Outcome Identity Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('b0000000-0000-4000-8000-00000000000b', 'b1111111-1111-4111-8111-11111111111b', 'manager', 'active');

insert into public.mise_actions (
  id, restaurant_id, action_type, execution_mode, status, autonomy_level,
  idempotency_key
) values (
  'b2222222-2222-4222-8222-22222222222b',
  'b0000000-0000-4000-8000-00000000000b',
  'send_supplier_order',
  'prepare',
  'executed',
  3,
  'send_supplier_order:b3333333-3333-4333-8333-33333333333b'
);

select has_function(
  'private',
  'enforce_action_outcome_padded_identity_key_evidence',
  'padded action outcome identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.action_outcomes (
      restaurant_id, action_id, expected_result, actual_result, measured_at,
      idempotency_key
    ) values (
      'b0000000-0000-4000-8000-00000000000b',
      'b2222222-2222-4222-8222-22222222222b',
      '{"deliveryStatus":"received"}'::jsonb,
      '{"deliveryStatus":"received"}'::jsonb,
      now(),
      '  supplier_delivery_outcome:padded-space-1  '
    )
  $sql$),
  'Action outcome idempotency key must be non-blank and unpadded',
  'direct insert rejects padded idempotency_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.action_outcomes (
      restaurant_id, action_id, expected_result, actual_result, measured_at,
      idempotency_key
    ) values (
      'b0000000-0000-4000-8000-00000000000b',
      'b2222222-2222-4222-8222-22222222222b',
      '{"deliveryStatus":"received"}'::jsonb,
      '{"deliveryStatus":"received"}'::jsonb,
      now(),
      E'\tsupplier_delivery_outcome:padded-tab-1\n'
    )
  $sql$),
  'Action outcome idempotency key must be non-blank and unpadded',
  'direct insert rejects tab/newline-padded idempotency_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.action_outcomes (
      restaurant_id, action_id, expected_result, actual_result, measured_at,
      lesson, idempotency_key
    ) values (
      'b0000000-0000-4000-8000-00000000000b',
      'b2222222-2222-4222-8222-22222222222b',
      '{"deliveryStatus":"received"}'::jsonb,
      '{"deliveryStatus":"received"}'::jsonb,
      now(),
      'Trimmed identity fixture',
      'supplier_delivery_outcome:padded-ok-1'
    )
  $sql$),
  null,
  'direct insert accepts trimmed identity keys'
);

select is(
  (select idempotency_key from public.action_outcomes
    where idempotency_key = 'supplier_delivery_outcome:padded-ok-1'),
  'supplier_delivery_outcome:padded-ok-1',
  'trimmed idempotency_key is stored unchanged'
);

select is(
  (select lesson from public.action_outcomes
    where idempotency_key = 'supplier_delivery_outcome:padded-ok-1'),
  'Trimmed identity fixture',
  'trimmed identity row retains operator-facing lesson'
);

select is(
  pg_temp.error_of($sql$
    insert into public.action_outcomes (
      restaurant_id, action_id, expected_result, actual_result, measured_at,
      idempotency_key
    ) values (
      'b0000000-0000-4000-8000-00000000000b',
      'b2222222-2222-4222-8222-22222222222b',
      '{"deliveryStatus":"received"}'::jsonb,
      '{"deliveryStatus":"received"}'::jsonb,
      now(),
      '  supplier_delivery_outcome:padded-ok-1  '
    )
  $sql$),
  'Action outcome idempotency key must be non-blank and unpadded',
  'padded twin of an existing trimmed key is rejected by shape, not uniqueness'
);

select is(
  (select count(*)::integer from public.action_outcomes
    where restaurant_id = 'b0000000-0000-4000-8000-00000000000b'
      and btrim(idempotency_key) = 'supplier_delivery_outcome:padded-ok-1'),
  1,
  'only the trimmed identity exists after padded twin is rejected'
);

select * from finish();
rollback;
