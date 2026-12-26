create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' gmail_connected_sender_evidence.test.sql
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
  ('e1111111-1111-4111-8111-11111111111e', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'gmail-connected-sender-evidence-owner@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('e0000000-0000-4000-8000-00000000000e', 'Gmail Connected Sender Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('e0000000-0000-4000-8000-00000000000e', 'e1111111-1111-4111-8111-11111111111e', 'owner', 'active');

select has_function(
  'private',
  'enforce_gmail_connected_sender_evidence',
  'gmail connected sender evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_email_connections (
      id, restaurant_id, provider, status, sender_email
    ) values (
      'e0000000-0000-4000-8000-000000000201',
      'e0000000-0000-4000-8000-00000000000e',
      'gmail',
      'connected',
      null
    )
  $sql$),
  'Gmail connected sender email is required',
  'direct restaurant_email_connections insert cannot mint connected without sender_email'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_email_connections (
      id, restaurant_id, provider, status, sender_email
    ) values (
      'e0000000-0000-4000-8000-000000000202',
      'e0000000-0000-4000-8000-00000000000e',
      'gmail',
      'connected',
      '   '
    )
  $sql$),
  'Gmail connected sender email is required',
  'direct restaurant_email_connections insert cannot mint connected with blank sender_email'
);

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_email_connections (
      id, restaurant_id, provider, status, sender_email
    ) values (
      'e0000000-0000-4000-8000-000000000203',
      'e0000000-0000-4000-8000-00000000000e',
      'gmail',
      'connected',
      'orders@mise-connected-sender.test'
    )
  $sql$),
  null,
  'direct restaurant_email_connections insert with connected remains allowed when sender_email is set'
);

-- Unique (restaurant_id, provider): clear the connected row before non-connected
-- inserts so the tip boundary, not the unique key, is under test.
delete from public.restaurant_email_connections
where restaurant_id = 'e0000000-0000-4000-8000-00000000000e';

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_email_connections (
      id, restaurant_id, provider, status, sender_email
    ) values (
      'e0000000-0000-4000-8000-000000000204',
      'e0000000-0000-4000-8000-00000000000e',
      'gmail',
      'not_connected',
      null
    )
  $sql$),
  null,
  'direct restaurant_email_connections insert can open not_connected without sender'
);

delete from public.restaurant_email_connections
where restaurant_id = 'e0000000-0000-4000-8000-00000000000e';

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_email_connections (
      id, restaurant_id, provider, status, sender_email
    ) values (
      'e0000000-0000-4000-8000-000000000205',
      'e0000000-0000-4000-8000-00000000000e',
      'gmail',
      'needs_reauth',
      null
    )
  $sql$),
  null,
  'direct restaurant_email_connections insert can mint needs_reauth without sender'
);

delete from public.restaurant_email_connections
where restaurant_id = 'e0000000-0000-4000-8000-00000000000e';

select is(
  pg_temp.error_of($sql$
    insert into public.restaurant_email_connections (
      id, restaurant_id, provider, status, sender_email
    ) values (
      'e0000000-0000-4000-8000-000000000206',
      'e0000000-0000-4000-8000-00000000000e',
      'gmail',
      'restricted',
      null
    )
  $sql$),
  null,
  'direct restaurant_email_connections insert can mint restricted without sender'
);

delete from public.restaurant_email_connections
where restaurant_id = 'e0000000-0000-4000-8000-00000000000e';

insert into public.restaurant_email_connections (
  id, restaurant_id, provider, status, sender_email
) values (
  'e0000000-0000-4000-8000-000000000207',
  'e0000000-0000-4000-8000-00000000000e',
  'gmail',
  'not_connected',
  null
);

select is(
  pg_temp.error_of($sql$
    update public.restaurant_email_connections
    set status = 'connected',
      sender_email = 'orders@mise-connected-sender.test'
    where id = 'e0000000-0000-4000-8000-000000000207'
  $sql$),
  null,
  'connected UPDATE with sender remains allowed (INSERT-only tip)'
);

select is(
  pg_temp.error_of($sql$
    update public.restaurant_email_connections
    set status = 'connected',
      sender_email = null
    where id = 'e0000000-0000-4000-8000-000000000207'
  $sql$),
  null,
  'connected UPDATE without sender remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
