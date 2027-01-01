create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' gmail_oauth_failure_code_padded_identity_key_evidence.test.sql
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
  ('a2111111-1111-4111-8111-11111111111a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-gmail-oauth-failure-code-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('a2000000-0000-4000-8000-00000000000a', 'Padded Gmail OAuth Failure Code Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('a2000000-0000-4000-8000-00000000000a', 'a2111111-1111-4111-8111-11111111111a', 'manager', 'active');

-- Callback reservations required by gmail_oauth_flows FK.
insert into private.edge_function_security_events (
  id, restaurant_id, actor_user_id, function_name, event_type, action
) values
  ('a2000000-0000-4000-8000-000000000901', 'a2000000-0000-4000-8000-00000000000a',
   'a2111111-1111-4111-8111-11111111111a', 'gmail-oauth-callback', 'allowed', 'reserve'),
  ('a2000000-0000-4000-8000-000000000902', 'a2000000-0000-4000-8000-00000000000a',
   'a2111111-1111-4111-8111-11111111111a', 'gmail-oauth-callback', 'allowed', 'reserve'),
  ('a2000000-0000-4000-8000-000000000903', 'a2000000-0000-4000-8000-00000000000a',
   'a2111111-1111-4111-8111-11111111111a', 'gmail-oauth-callback', 'allowed', 'reserve'),
  ('a2000000-0000-4000-8000-000000000904', 'a2000000-0000-4000-8000-00000000000a',
   'a2111111-1111-4111-8111-11111111111a', 'gmail-oauth-callback', 'allowed', 'reserve'),
  ('a2000000-0000-4000-8000-000000000905', 'a2000000-0000-4000-8000-00000000000a',
   'a2111111-1111-4111-8111-11111111111a', 'gmail-oauth-callback', 'allowed', 'reserve'),
  ('a2000000-0000-4000-8000-000000000906', 'a2000000-0000-4000-8000-00000000000a',
   'a2111111-1111-4111-8111-11111111111a', 'gmail-oauth-callback', 'allowed', 'reserve');

select has_function(
  'private',
  'enforce_gmail_oauth_failure_code_padded_identity_key_evidence',
  'padded Gmail OAuth failure_code identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into private.gmail_oauth_flows (
      id, restaurant_id, actor_user_id, callback_reservation_id,
      state_hash, pkce_verifier_secret_id, expires_at, failed_at, failure_code
    ) values (
      'a2000000-0000-4000-8000-000000000201',
      'a2000000-0000-4000-8000-00000000000a',
      'a2111111-1111-4111-8111-11111111111a',
      'a2000000-0000-4000-8000-000000000901',
      'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      'a2000000-0000-4000-8000-000000000801',
      now() + interval '10 minutes',
      now(),
      '  provider_denied  '
    )
  $sql$),
  'Gmail OAuth failure code must be unpadded',
  'direct insert rejects padded failure_code'
);

select is(
  pg_temp.error_of($sql$
    insert into private.gmail_oauth_flows (
      id, restaurant_id, actor_user_id, callback_reservation_id,
      state_hash, pkce_verifier_secret_id, expires_at, failed_at, failure_code
    ) values (
      'a2000000-0000-4000-8000-000000000202',
      'a2000000-0000-4000-8000-00000000000a',
      'a2111111-1111-4111-8111-11111111111a',
      'a2000000-0000-4000-8000-000000000902',
      'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
      'a2000000-0000-4000-8000-000000000802',
      now() + interval '10 minutes',
      now(),
      E'\tprovider_denied\n'
    )
  $sql$),
  'Gmail OAuth failure code must be unpadded',
  'direct insert rejects tab/newline-padded failure_code'
);

select is(
  pg_temp.error_of($sql$
    insert into private.gmail_oauth_flows (
      id, restaurant_id, actor_user_id, callback_reservation_id,
      state_hash, pkce_verifier_secret_id, expires_at, failed_at, failure_code
    ) values (
      'a2000000-0000-4000-8000-000000000203',
      'a2000000-0000-4000-8000-00000000000a',
      'a2111111-1111-4111-8111-11111111111a',
      'a2000000-0000-4000-8000-000000000903',
      'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc',
      'a2000000-0000-4000-8000-000000000803',
      now() + interval '10 minutes',
      now(),
      'provider_denied'
    )
  $sql$),
  null,
  'direct insert accepts trimmed failure_code'
);

select is(
  (select failure_code from private.gmail_oauth_flows
    where id = 'a2000000-0000-4000-8000-000000000203'),
  'provider_denied',
  'trimmed failure_code is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into private.gmail_oauth_flows (
      id, restaurant_id, actor_user_id, callback_reservation_id,
      state_hash, pkce_verifier_secret_id, expires_at
    ) values (
      'a2000000-0000-4000-8000-000000000204',
      'a2000000-0000-4000-8000-00000000000a',
      'a2111111-1111-4111-8111-11111111111a',
      'a2000000-0000-4000-8000-000000000904',
      'dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd',
      'a2000000-0000-4000-8000-000000000804',
      now() + interval '10 minutes'
    )
  $sql$),
  null,
  'direct insert accepts null failure_code on open flow'
);

select is(
  pg_temp.error_of($sql$
    insert into private.gmail_oauth_flows (
      id, restaurant_id, actor_user_id, callback_reservation_id,
      state_hash, pkce_verifier_secret_id, expires_at, failed_at, failure_code
    ) values (
      'a2000000-0000-4000-8000-000000000205',
      'a2000000-0000-4000-8000-00000000000a',
      'a2111111-1111-4111-8111-11111111111a',
      'a2000000-0000-4000-8000-000000000905',
      'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
      'a2000000-0000-4000-8000-000000000805',
      now() + interval '10 minutes',
      now(),
      '  provider_denied  '
    )
  $sql$),
  'Gmail OAuth failure code must be unpadded',
  'padded twin of an existing trimmed failure_code is rejected by shape'
);

select is(
  (select count(*)::integer from private.gmail_oauth_flows
    where btrim(coalesce(failure_code, '')) = 'provider_denied'),
  1,
  'only the trimmed failure_code exists after padded twin is rejected'
);

-- Soft-seq note: tip already has gmail_oauth_flows_failure_evidence (#1804)
-- and failed_at evidence (#1797). Whitespace-only with failed_at is rejected
-- by this padded tip first (alphabetical BEFORE trigger order places
-- failure_code_padded before failure_evidence). Tip leave-alone probes were
-- retargeted onto the same exact unpadded message.
select is(
  pg_temp.error_of($sql$
    insert into private.gmail_oauth_flows (
      id, restaurant_id, actor_user_id, callback_reservation_id,
      state_hash, pkce_verifier_secret_id, expires_at, failed_at, failure_code
    ) values (
      'a2000000-0000-4000-8000-000000000206',
      'a2000000-0000-4000-8000-00000000000a',
      'a2111111-1111-4111-8111-11111111111a',
      'a2000000-0000-4000-8000-000000000906',
      'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff',
      'a2000000-0000-4000-8000-000000000806',
      now() + interval '10 minutes',
      now(),
      '   '
    )
  $sql$),
  'Gmail OAuth failure code must be unpadded',
  'direct insert rejects whitespace-only failure_code before length CHECK'
);

select is(
  pg_temp.error_of($sql$
    update private.gmail_oauth_flows
    set failed_at = now(),
        failure_code = '  superseded  '
    where id = 'a2000000-0000-4000-8000-000000000204'
  $sql$),
  'Gmail OAuth failure code must be unpadded',
  'direct update rejects padded failure_code'
);

select is(
  pg_temp.error_of($sql$
    update private.gmail_oauth_flows
    set failed_at = now(),
        failure_code = 'superseded'
    where id = 'a2000000-0000-4000-8000-000000000204'
  $sql$),
  null,
  'direct update accepts trimmed failure_code'
);

select * from finish();
rollback;
