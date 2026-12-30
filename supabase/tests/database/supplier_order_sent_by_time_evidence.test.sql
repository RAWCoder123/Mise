create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' supplier_order_sent_by_time_evidence.test.sql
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
  ('e1111111-1111-4111-8111-11111111111e', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'supplier-order-sent-by-time-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('e0000000-0000-4000-8000-00000000000e', 'Supplier Order Sent-By Time Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('e0000000-0000-4000-8000-00000000000e', 'e1111111-1111-4111-8111-11111111111e', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('e0000000-0000-4000-8000-000000000090', 'e0000000-0000-4000-8000-00000000000e', 'Evidence Produce Sent By Time', 'evidence produce sent by time');

select has_function(
  'private',
  'enforce_supplier_order_sent_by_time_evidence',
  'supplier order sent_by time evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      restaurant_id, supplier_id, supplier_name, order_message, status,
      sent_by_user_id, sent_at
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000090',
      'Evidence Produce Sent By Time', 'null sent_at on draft probe', 'draft',
      'e1111111-1111-4111-8111-11111111111e',
      null
    )
  $sql$),
  'Supplier order send time is required',
  'direct supplier_orders insert cannot mint sent_by_user_id without sent_at on draft'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      restaurant_id, supplier_id, supplier_name, order_message, status,
      sent_by_user_id, sent_at
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000090',
      'Evidence Produce Sent By Time', 'null sent_at on sent probe', 'sent',
      'e1111111-1111-4111-8111-11111111111e',
      null
    )
  $sql$),
  'Supplier order send time is required',
  'direct supplier_orders insert cannot mint sent_by_user_id without sent_at on sent'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      id, restaurant_id, supplier_id, supplier_name, order_message, status
    ) values (
      'e0000000-0000-4000-8000-0000000000ea',
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000090',
      'Evidence Produce Sent By Time', 'null-actor draft fixture', 'draft'
    )
  $sql$),
  null,
  'direct supplier_orders insert can open draft without sent_by_user_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      id, restaurant_id, supplier_id, supplier_name, order_message, status,
      sent_by_user_id, sent_at
    ) values (
      'e0000000-0000-4000-8000-0000000000eb',
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000090',
      'Evidence Produce Sent By Time', 'stamped pair on draft', 'draft',
      'e1111111-1111-4111-8111-11111111111e', '2026-11-30T00:00:00Z'::timestamptz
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
      'e0000000-0000-4000-8000-0000000000ec',
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000090',
      'Evidence Produce Sent By Time', 'stamped pair on sent', 'sent',
      'e1111111-1111-4111-8111-11111111111e', '2026-11-30T00:00:00Z'::timestamptz
    )
  $sql$),
  null,
  'direct supplier_orders insert with matching actor and time remains allowed on sent'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      id, restaurant_id, supplier_id, supplier_name, order_message, status,
      sent_at
    ) values (
      'e0000000-0000-4000-8000-0000000000ed',
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000090',
      'Evidence Produce Sent By Time', 'time without actor remains allowed', 'draft',
      '2026-11-30T00:00:00Z'::timestamptz
    )
  $sql$),
  'Supplier order sender is required',
  'tip coexistence: companion time⇒actor tip rejects sent_at without sent_by_user_id'
);

select is(
  pg_temp.error_of($sql$
    update public.supplier_orders
    set status = 'sent',
      sent_by_user_id = 'e1111111-1111-4111-8111-11111111111e',
      sent_at = clock_timestamp()
    where id = 'e0000000-0000-4000-8000-0000000000ea'
  $sql$),
  null,
  'mark-sent UPDATE with actor and time remains allowed (INSERT-only tip)'
);

select is(
  (
    select (sent_by_user_id is not null and sent_at is not null)
    from public.supplier_orders
    where id = 'e0000000-0000-4000-8000-0000000000ea'
  ),
  true,
  'mark-sent UPDATE stamps sent_by_user_id and sent_at together'
);

select is(
  (
    select status
    from public.supplier_orders
    where id = 'e0000000-0000-4000-8000-0000000000ea'
  ),
  'sent',
  'mark-sent UPDATE reaches sent status under the INSERT-only tip'
);

select * from finish();
rollback;
