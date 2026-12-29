create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' gmail_provider_subject_padded_identity_key_evidence.test.sql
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
  ('c1111111-1111-4111-8111-11111111111c', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-gmail-provider-subject-identity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('c0000000-0000-4000-8000-00000000000b', 'Padded Gmail Provider Subject Kitchen A', 'Cafe', 'UTC'),
  ('c0000000-0000-4000-8000-00000000000c', 'Padded Gmail Provider Subject Kitchen B', 'Cafe', 'UTC'),
  ('c0000000-0000-4000-8000-00000000000d', 'Padded Gmail Provider Subject Kitchen C', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('c0000000-0000-4000-8000-00000000000b', 'c1111111-1111-4111-8111-11111111111c', 'manager', 'active'),
  ('c0000000-0000-4000-8000-00000000000c', 'c1111111-1111-4111-8111-11111111111c', 'manager', 'active'),
  ('c0000000-0000-4000-8000-00000000000d', 'c1111111-1111-4111-8111-11111111111c', 'manager', 'active');

-- Seed a credential used only by the UPDATE assertions below.
insert into private.gmail_credentials (
  id, restaurant_id, provider_subject, sender_email, refresh_token_secret_id,
  granted_scopes, connected_by_user_id
) values (
  'c0000000-0000-4000-8000-000000000604',
  'c0000000-0000-4000-8000-00000000000d',
  '108000000000000000004',
  'update-base@mise.test',
  'c0000000-0000-4000-8000-000000000704',
  array['https://www.googleapis.com/auth/gmail.send']::text[],
  'c1111111-1111-4111-8111-11111111111c'
);

select has_function(
  'private',
  'enforce_gmail_provider_subject_padded_identity_key_evidence',
  'padded Gmail provider subject identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into private.gmail_credentials (
      id, restaurant_id, provider_subject, sender_email, refresh_token_secret_id,
      granted_scopes, connected_by_user_id
    ) values (
      'c0000000-0000-4000-8000-000000000601',
      'c0000000-0000-4000-8000-00000000000b',
      '  108000000000000000001  ',
      'padded-insert@mise.test',
      'c0000000-0000-4000-8000-000000000701',
      array['https://www.googleapis.com/auth/gmail.send']::text[],
      'c1111111-1111-4111-8111-11111111111c'
    )
  $sql$),
  'Gmail credential provider subject must be unpadded',
  'direct insert rejects padded provider_subject'
);

select is(
  pg_temp.error_of($sql$
    insert into private.gmail_credentials (
      id, restaurant_id, provider_subject, sender_email, refresh_token_secret_id,
      granted_scopes, connected_by_user_id
    ) values (
      'c0000000-0000-4000-8000-000000000602',
      'c0000000-0000-4000-8000-00000000000b',
      E'\t108000000000000000002\n',
      'tab-padded-insert@mise.test',
      'c0000000-0000-4000-8000-000000000702',
      array['https://www.googleapis.com/auth/gmail.send']::text[],
      'c1111111-1111-4111-8111-11111111111c'
    )
  $sql$),
  'Gmail credential provider subject must be unpadded',
  'direct insert rejects tab/newline-padded provider_subject'
);

select is(
  pg_temp.error_of($sql$
    insert into private.gmail_credentials (
      id, restaurant_id, provider_subject, sender_email, refresh_token_secret_id,
      granted_scopes, connected_by_user_id
    ) values (
      'c0000000-0000-4000-8000-000000000603',
      'c0000000-0000-4000-8000-00000000000b',
      '108000000000000000003',
      'trimmed-insert@mise.test',
      'c0000000-0000-4000-8000-000000000703',
      array['https://www.googleapis.com/auth/gmail.send']::text[],
      'c1111111-1111-4111-8111-11111111111c'
    )
  $sql$),
  null,
  'direct insert accepts trimmed provider_subject'
);

select is(
  (select provider_subject from private.gmail_credentials
    where id = 'c0000000-0000-4000-8000-000000000603'),
  '108000000000000000003',
  'trimmed provider_subject is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into private.gmail_credentials (
      id, restaurant_id, provider_subject, sender_email, refresh_token_secret_id,
      granted_scopes, connected_by_user_id
    ) values (
      'c0000000-0000-4000-8000-000000000605',
      'c0000000-0000-4000-8000-00000000000c',
      '  108000000000000000003  ',
      'padded-twin@mise.test',
      'c0000000-0000-4000-8000-000000000705',
      array['https://www.googleapis.com/auth/gmail.send']::text[],
      'c1111111-1111-4111-8111-11111111111c'
    )
  $sql$),
  'Gmail credential provider subject must be unpadded',
  'padded twin of an existing trimmed provider_subject is rejected by shape'
);

select is(
  (select count(*)::integer from private.gmail_credentials
    where btrim(provider_subject) = '108000000000000000003'),
  1,
  'only the trimmed provider_subject exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into private.gmail_credentials (
      id, restaurant_id, provider_subject, sender_email, refresh_token_secret_id,
      granted_scopes, connected_by_user_id
    ) values (
      'c0000000-0000-4000-8000-000000000606',
      'c0000000-0000-4000-8000-00000000000c',
      '      ',
      'whitespace-only@mise.test',
      'c0000000-0000-4000-8000-000000000706',
      array['https://www.googleapis.com/auth/gmail.send']::text[],
      'c1111111-1111-4111-8111-11111111111c'
    )
  $sql$),
  'Gmail credential provider subject must be unpadded',
  'direct insert rejects whitespace-only provider_subject before length CHECK'
);

select is(
  pg_temp.error_of($sql$
    update private.gmail_credentials
    set provider_subject = '  108000000000000000099  '
    where id = 'c0000000-0000-4000-8000-000000000604'
  $sql$),
  'Gmail credential provider subject must be unpadded',
  'direct update rejects padded provider_subject'
);

select is(
  pg_temp.error_of($sql$
    update private.gmail_credentials
    set provider_subject = '108000000000000000098'
    where id = 'c0000000-0000-4000-8000-000000000604'
  $sql$),
  null,
  'direct update accepts trimmed provider_subject'
);

select * from finish();
rollback;
