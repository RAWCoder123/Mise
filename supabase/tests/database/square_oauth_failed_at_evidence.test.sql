create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' square_oauth_failed_at_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(9);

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
   'authenticated', 'authenticated', 'square-oauth-failed-at-evidence-owner@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('d0000000-0000-4000-8000-00000000000d', 'Square OAuth Failed At Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('d0000000-0000-4000-8000-00000000000d', 'd1111111-1111-4111-8111-11111111111d', 'owner', 'active');

-- Callback reservations required by square_oauth_flows FK.
insert into private.edge_function_security_events (
  id, restaurant_id, actor_user_id, function_name, event_type, action
) values
  ('d0000000-0000-4000-8000-000000000901', 'd0000000-0000-4000-8000-00000000000d',
   'd1111111-1111-4111-8111-11111111111d', 'square-oauth-callback', 'allowed', 'reserve'),
  ('d0000000-0000-4000-8000-000000000902', 'd0000000-0000-4000-8000-00000000000d',
   'd1111111-1111-4111-8111-11111111111d', 'square-oauth-callback', 'allowed', 'reserve'),
  ('d0000000-0000-4000-8000-000000000903', 'd0000000-0000-4000-8000-00000000000d',
   'd1111111-1111-4111-8111-11111111111d', 'square-oauth-callback', 'allowed', 'reserve'),
  ('d0000000-0000-4000-8000-000000000904', 'd0000000-0000-4000-8000-00000000000d',
   'd1111111-1111-4111-8111-11111111111d', 'square-oauth-callback', 'allowed', 'reserve'),
  ('d0000000-0000-4000-8000-000000000905', 'd0000000-0000-4000-8000-00000000000d',
   'd1111111-1111-4111-8111-11111111111d', 'square-oauth-callback', 'allowed', 'reserve'),
  ('d0000000-0000-4000-8000-000000000906', 'd0000000-0000-4000-8000-00000000000d',
   'd1111111-1111-4111-8111-11111111111d', 'square-oauth-callback', 'allowed', 'reserve'),
  ('d0000000-0000-4000-8000-000000000907', 'd0000000-0000-4000-8000-00000000000d',
   'd1111111-1111-4111-8111-11111111111d', 'square-oauth-callback', 'allowed', 'reserve');

select has_function(
  'private',
  'enforce_square_oauth_failed_at_evidence',
  'square oauth failed_at evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into private.square_oauth_flows (
      id, restaurant_id, actor_user_id, callback_reservation_id,
      state_hash, pkce_verifier_secret_id, expires_at, failure_code
    ) values (
      'd0000000-0000-4000-8000-000000000201',
      'd0000000-0000-4000-8000-00000000000d',
      'd1111111-1111-4111-8111-11111111111d',
      'd0000000-0000-4000-8000-000000000901',
      'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      'd0000000-0000-4000-8000-000000000801',
      now() + interval '10 minutes',
      'provider_denied'
    )
  $sql$),
  'Square OAuth failure time is required',
  'direct square_oauth_flows insert cannot mint failure_code without failed_at'
);

select is(
  pg_temp.error_of($sql$
    insert into private.square_oauth_flows (
      id, restaurant_id, actor_user_id, callback_reservation_id,
      state_hash, pkce_verifier_secret_id, expires_at, failure_code
    ) values (
      'd0000000-0000-4000-8000-000000000202',
      'd0000000-0000-4000-8000-00000000000d',
      'd1111111-1111-4111-8111-11111111111d',
      'd0000000-0000-4000-8000-000000000902',
      'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
      'd0000000-0000-4000-8000-000000000802',
      now() + interval '10 minutes',
      'superseded'
    )
  $sql$),
  'Square OAuth failure time is required',
  'direct square_oauth_flows insert cannot mint superseded failure_code without failed_at'
);

select is(
  pg_temp.error_of($sql$
    insert into private.square_oauth_flows (
      id, restaurant_id, actor_user_id, callback_reservation_id,
      state_hash, pkce_verifier_secret_id, expires_at, failed_at, failure_code
    ) values (
      'd0000000-0000-4000-8000-000000000203',
      'd0000000-0000-4000-8000-00000000000d',
      'd1111111-1111-4111-8111-11111111111d',
      'd0000000-0000-4000-8000-000000000903',
      'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
      'd0000000-0000-4000-8000-000000000803',
      now() + interval '10 minutes',
      now(),
      'provider_denied'
    )
  $sql$),
  null,
  'direct square_oauth_flows insert with failure_code remains allowed when failed_at is set'
);

select is(
  pg_temp.error_of($sql$
    insert into private.square_oauth_flows (
      id, restaurant_id, actor_user_id, callback_reservation_id,
      state_hash, pkce_verifier_secret_id, expires_at
    ) values (
      'd0000000-0000-4000-8000-000000000204',
      'd0000000-0000-4000-8000-00000000000d',
      'd1111111-1111-4111-8111-11111111111d',
      'd0000000-0000-4000-8000-000000000904',
      'dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd',
      'd0000000-0000-4000-8000-000000000804',
      now() + interval '10 minutes'
    )
  $sql$),
  null,
  'direct square_oauth_flows insert can open a flow without failure time'
);

select is(
  pg_temp.error_of($sql$
    insert into private.square_oauth_flows (
      id, restaurant_id, actor_user_id, callback_reservation_id,
      state_hash, pkce_verifier_secret_id, expires_at, completed_at, claimed_at
    ) values (
      'd0000000-0000-4000-8000-000000000205',
      'd0000000-0000-4000-8000-00000000000d',
      'd1111111-1111-4111-8111-11111111111d',
      'd0000000-0000-4000-8000-000000000905',
      'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
      'd0000000-0000-4000-8000-000000000805',
      now() + interval '10 minutes',
      now(),
      now()
    )
  $sql$),
  null,
  'direct square_oauth_flows insert can mint completed_at without failure time'
);

-- Soft-seq with Square OAuth failure_code padded (#1475 / soft-seq ready):
-- whitespace-only failure_code is no longer unconstrained once the padded tip
-- lands. This tip still does not require failed_at for blank-after-trim codes;
-- the padded tip owns the exact rejection. Null / omitted failure_code open
-- inserts remain the leave-alone path for this tip.
select is(
  pg_temp.error_of($sql$
    insert into private.square_oauth_flows (
      id, restaurant_id, actor_user_id, callback_reservation_id,
      state_hash, pkce_verifier_secret_id, expires_at, failure_code
    ) values (
      'd0000000-0000-4000-8000-000000000206',
      'd0000000-0000-4000-8000-00000000000d',
      'd1111111-1111-4111-8111-11111111111d',
      'd0000000-0000-4000-8000-000000000906',
      'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
      'd0000000-0000-4000-8000-000000000806',
      now() + interval '10 minutes',
      '   '
    )
  $sql$),
  'Square OAuth failure code must be unpadded',
  'direct square_oauth_flows insert with whitespace-only failure_code is owned by padded tip'
);

insert into private.square_oauth_flows (
  id, restaurant_id, actor_user_id, callback_reservation_id,
  state_hash, pkce_verifier_secret_id, expires_at
) values (
  'd0000000-0000-4000-8000-000000000207',
  'd0000000-0000-4000-8000-00000000000d',
  'd1111111-1111-4111-8111-11111111111d',
  'd0000000-0000-4000-8000-000000000907',
  '1111111111111111111111111111111111111111111111111111111111111111',
  'd0000000-0000-4000-8000-000000000807',
  now() + interval '10 minutes'
);

select is(
  pg_temp.error_of($sql$
    update private.square_oauth_flows
    set failed_at = now(),
      failure_code = 'provider_denied'
    where id = 'd0000000-0000-4000-8000-000000000207'
      and failed_at is null
  $sql$),
  null,
  'failure UPDATE with evidence remains allowed (INSERT-only tip)'
);

select is(
  pg_temp.error_of($sql$
    update private.square_oauth_flows
    set failure_code = 'provider_denied'
    where id = 'd0000000-0000-4000-8000-000000000204'
      and failed_at is null
  $sql$),
  null,
  'failure_code UPDATE without failed_at remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
