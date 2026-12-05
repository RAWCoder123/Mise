create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' supplier_order_sent_at_actor_evidence.test.sql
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
  ('a1111111-1111-4111-8111-11111111111a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'supplier-order-sent-at-actor-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('a0000000-0000-4000-8000-00000000000a', 'Supplier Order Sent-At Actor Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('a0000000-0000-4000-8000-00000000000a', 'a1111111-1111-4111-8111-11111111111a', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('a0000000-0000-4000-8000-000000000090', 'a0000000-0000-4000-8000-00000000000a', 'Evidence Produce Sent At Actor', 'evidence produce sent at actor');

select has_function(
  'private',
  'enforce_supplier_order_sent_at_actor_evidence',
  'supplier order sent_at actor evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      restaurant_id, supplier_id, supplier_name, order_message, status,
      sent_by_user_id, sent_at
    ) values (
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000090',
      'Evidence Produce Sent At Actor', 'null sent_by on draft probe', 'draft',
      null,
      '2026-11-30T02:00:00Z'::timestamptz
    )
  $sql$),
  'Supplier order sender is required',
  'direct supplier_orders insert cannot mint sent_at without sent_by_user_id on draft'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      restaurant_id, supplier_id, supplier_name, order_message, status,
      sent_by_user_id, sent_at
    ) values (
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000090',
      'Evidence Produce Sent At Actor', 'null sent_by on sent probe', 'sent',
      null,
      '2026-11-30T02:00:00Z'::timestamptz
    )
  $sql$),
  'Supplier order sender is required',
  'direct supplier_orders insert cannot mint sent_at without sent_by_user_id on sent'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      id, restaurant_id, supplier_id, supplier_name, order_message, status
    ) values (
      'a0000000-0000-4000-8000-0000000000aa',
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000090',
      'Evidence Produce Sent At Actor', 'null-time draft fixture', 'draft'
    )
  $sql$),
  null,
  'direct supplier_orders insert can open draft without sent_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      id, restaurant_id, supplier_id, supplier_name, order_message, status,
      sent_by_user_id, sent_at
    ) values (
      'a0000000-0000-4000-8000-0000000000ab',
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000090',
      'Evidence Produce Sent At Actor', 'stamped pair on draft', 'draft',
      'a1111111-1111-4111-8111-11111111111a', '2026-11-30T02:00:00Z'::timestamptz
    )
  $sql$),
  null,
  'direct supplier_orders insert with matching actor and time remains allowed on draft'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      id, restaurant_id, supplier_id, supplier_name, order_message, status,
      sent_by_user_id, sent_at
    ) values (
      'a0000000-0000-4000-8000-0000000000ac',
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000090',
      'Evidence Produce Sent At Actor', 'stamped pair on sent', 'sent',
      'a1111111-1111-4111-8111-11111111111a', '2026-11-30T02:00:00Z'::timestamptz
    )
  $sql$),
  null,
  'direct supplier_orders insert with matching actor and time remains allowed on sent'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      id, restaurant_id, supplier_id, supplier_name, order_message, status,
      sent_by_user_id, sent_at
    ) values (
      'a0000000-0000-4000-8000-0000000000ad',
      'a0000000-0000-4000-8000-00000000000a',
      'a0000000-0000-4000-8000-000000000090',
      'Evidence Produce Sent At Actor', 'stamped pair on completed', 'completed',
      'a1111111-1111-4111-8111-11111111111a', '2026-11-30T02:00:00Z'::timestamptz
    )
  $sql$),
  null,
  'direct supplier_orders insert with matching actor and time remains allowed on completed'
);

select is(
  pg_temp.error_of($sql$
    update public.supplier_orders
    set status = 'sent',
      sent_by_user_id = 'a1111111-1111-4111-8111-11111111111a',
      sent_at = clock_timestamp()
    where id = 'a0000000-0000-4000-8000-0000000000aa'
  $sql$),
  null,
  'mark-sent UPDATE with actor and time remains allowed (INSERT-only tip)'
);

select is(
  (
    select (sent_by_user_id is not null and sent_at is not null)
    from public.supplier_orders
    where id = 'a0000000-0000-4000-8000-0000000000aa'
  ),
  true,
  'mark-sent UPDATE stamps sent_by_user_id and sent_at together'
);

select is(
  (
    select status
    from public.supplier_orders
    where id = 'a0000000-0000-4000-8000-0000000000aa'
  ),
  'sent',
  'mark-sent UPDATE reaches sent status under the INSERT-only tip'
);

select * from finish();
rollback;
