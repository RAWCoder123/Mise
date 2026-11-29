create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' supplier_order_purchase_authority_evaluated_at_evidence.test.sql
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
  ('c1111111-1111-4111-8111-11111111111c', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'supplier-order-purchase-authority-evaluated-at-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('c0000000-0000-4000-8000-00000000000c', 'Supplier Order Purchase Authority Evaluated At Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('c0000000-0000-4000-8000-00000000000c', 'c1111111-1111-4111-8111-11111111111c', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('c0000000-0000-4000-8000-000000000010', 'c0000000-0000-4000-8000-00000000000c', 'Evaluated At Evidence Produce', 'evaluated at evidence produce');

select has_function(
  'private',
  'enforce_supplier_order_purchase_authority_evaluated_at_evidence',
  'supplier order purchase authority evaluated_at evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      restaurant_id, supplier_id, supplier_name, order_message, status, delivery_date,
      purchase_authority
    ) values (
      'c0000000-0000-4000-8000-00000000000c',
      'c0000000-0000-4000-8000-000000000010',
      'Evaluated At Evidence Produce',
      'Non-empty authority without evaluation time on draft',
      'draft', current_date + 1,
      '{"c0000000-0000-4000-8000-000000000101":{"ready":true,"version":"mise.purchase_authority.v1"}}'::jsonb
    )
  $sql$),
  'Supplier order purchase authority evaluation time is required',
  'direct supplier_orders insert cannot mint non-empty purchase_authority on draft without purchase_authority_evaluated_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      restaurant_id, supplier_id, supplier_name, order_message, status, delivery_date,
      purchase_authority
    ) values (
      'c0000000-0000-4000-8000-00000000000c',
      'c0000000-0000-4000-8000-000000000010',
      'Evaluated At Evidence Produce',
      'Non-empty authority without evaluation time on sent',
      'sent', current_date + 1,
      '{"c0000000-0000-4000-8000-000000000102":{"ready":true,"version":"mise.purchase_authority.v1"}}'::jsonb
    )
  $sql$),
  'Supplier order purchase authority evaluation time is required',
  'direct supplier_orders insert cannot mint non-empty purchase_authority on sent without purchase_authority_evaluated_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      id, restaurant_id, supplier_id, supplier_name, order_message, status, delivery_date,
      purchase_authority, purchase_authority_evaluated_at
    ) values (
      'c0000000-0000-4000-8000-000000000201',
      'c0000000-0000-4000-8000-00000000000c',
      'c0000000-0000-4000-8000-000000000010',
      'Evaluated At Evidence Produce',
      'Non-empty authority with evaluation time',
      'draft', current_date + 1,
      '{"c0000000-0000-4000-8000-000000000103":{"ready":true,"version":"mise.purchase_authority.v1"}}'::jsonb,
      now()
    )
  $sql$),
  null,
  'direct supplier_orders insert with purchase_authority_evaluated_at remains allowed when purchase_authority is non-empty'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      id, restaurant_id, supplier_id, supplier_name, order_message, status, delivery_date
    ) values (
      'c0000000-0000-4000-8000-000000000202',
      'c0000000-0000-4000-8000-00000000000c',
      'c0000000-0000-4000-8000-000000000010',
      'Evaluated At Evidence Produce',
      'Empty authority draft without evaluation time',
      'draft', current_date + 1
    )
  $sql$),
  null,
  'direct supplier_orders insert can open draft with empty purchase_authority without purchase_authority_evaluated_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      id, restaurant_id, supplier_id, supplier_name, order_message, status, delivery_date,
      purchase_authority, purchase_authority_evaluated_at
    ) values (
      'c0000000-0000-4000-8000-000000000203',
      'c0000000-0000-4000-8000-00000000000c',
      'c0000000-0000-4000-8000-000000000010',
      'Evaluated At Evidence Produce',
      'Approve INSERT opens empty authority with evaluation time',
      'draft', current_date + 1,
      '{}'::jsonb,
      now()
    )
  $sql$),
  null,
  'direct supplier_orders insert can open empty purchase_authority with purchase_authority_evaluated_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.supplier_orders (
      id, restaurant_id, supplier_id, supplier_name, order_message, status, delivery_date,
      purchase_authority
    ) values (
      'c0000000-0000-4000-8000-000000000204',
      'c0000000-0000-4000-8000-00000000000c',
      'c0000000-0000-4000-8000-000000000010',
      'Evaluated At Evidence Produce',
      'Non-empty authority without evaluation time on completed',
      'completed', current_date + 1,
      '{"c0000000-0000-4000-8000-000000000104":{"ready":true,"version":"mise.purchase_authority.v1"}}'::jsonb
    )
  $sql$),
  'Supplier order purchase authority evaluation time is required',
  'direct supplier_orders insert cannot mint non-empty purchase_authority on completed without purchase_authority_evaluated_at'
);

insert into public.supplier_orders (
  id, restaurant_id, supplier_id, supplier_name, order_message, status, delivery_date
) values (
  'c0000000-0000-4000-8000-000000000205',
  'c0000000-0000-4000-8000-00000000000c',
  'c0000000-0000-4000-8000-000000000010',
  'Evaluated At Evidence Produce',
  'Approve UPDATE escape',
  'draft', current_date + 1
);

select is(
  pg_temp.error_of($sql$
    update public.supplier_orders
    set purchase_authority = '{"c0000000-0000-4000-8000-000000000105":{"ready":true,"version":"mise.purchase_authority.v1"}}'::jsonb,
      purchase_authority_evaluated_at = null
    where id = 'c0000000-0000-4000-8000-000000000205'
      and status = 'draft'
  $sql$),
  null,
  'approve UPDATE without purchase_authority_evaluated_at remains allowed (INSERT-only tip)'
);

select is(
  pg_temp.error_of($sql$
    update public.supplier_orders
    set purchase_authority = '{"c0000000-0000-4000-8000-000000000105":{"ready":true,"version":"mise.purchase_authority.v1"}}'::jsonb,
      purchase_authority_evaluated_at = now()
    where id = 'c0000000-0000-4000-8000-000000000205'
  $sql$),
  null,
  'approve UPDATE with non-empty purchase_authority and purchase_authority_evaluated_at remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
