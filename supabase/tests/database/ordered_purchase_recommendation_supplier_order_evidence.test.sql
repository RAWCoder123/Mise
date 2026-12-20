create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' ordered_purchase_recommendation_supplier_order_evidence.test.sql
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
  ('d1111111-1111-4111-8111-11111111111c', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'ordered-recommendation-supplier-order-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('d0000000-0000-4000-8000-00000000000c', 'Ordered Recommendation Supplier Order Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('d0000000-0000-4000-8000-00000000000c', 'd1111111-1111-4111-8111-11111111111c', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('d0000000-0000-4000-8000-000000000010', 'd0000000-0000-4000-8000-00000000000c', 'Evidence Produce', 'evidence produce');

insert into public.inventory_items (
  id, restaurant_id, item_name, category, unit, current_quantity,
  par_level, reorder_threshold, estimated_unit_cost, supplier_id, supplier_name
) values
  (
    'd0000000-0000-4000-8000-000000000011',
    'd0000000-0000-4000-8000-00000000000c',
    'Roma tomatoes',
    'Produce',
    'case',
    1,
    4,
    2,
    8,
    'd0000000-0000-4000-8000-000000000010',
    'Evidence Produce'
  ),
  (
    'd0000000-0000-4000-8000-000000000012',
    'd0000000-0000-4000-8000-00000000000c',
    'Basil',
    'Produce',
    'case',
    1,
    4,
    2,
    8,
    'd0000000-0000-4000-8000-000000000010',
    'Evidence Produce'
  ),
  (
    'd0000000-0000-4000-8000-000000000013',
    'd0000000-0000-4000-8000-00000000000c',
    'Garlic',
    'Produce',
    'case',
    1,
    4,
    2,
    8,
    'd0000000-0000-4000-8000-000000000010',
    'Evidence Produce'
  ),
  (
    'd0000000-0000-4000-8000-000000000014',
    'd0000000-0000-4000-8000-00000000000c',
    'Onion',
    'Produce',
    'case',
    1,
    4,
    2,
    8,
    'd0000000-0000-4000-8000-000000000010',
    'Evidence Produce'
  ),
  (
    'd0000000-0000-4000-8000-000000000015',
    'd0000000-0000-4000-8000-00000000000c',
    'Parsley',
    'Produce',
    'case',
    1,
    4,
    2,
    8,
    'd0000000-0000-4000-8000-000000000010',
    'Evidence Produce'
  );

insert into public.supplier_orders (
  id, restaurant_id, supplier_id, supplier_name, order_message, status
) values
  (
    'd0000000-0000-4000-8000-000000000201',
    'd0000000-0000-4000-8000-00000000000c',
    'd0000000-0000-4000-8000-000000000010',
    'Evidence Produce',
    'Ordered recommendation supplier-order evidence draft',
    'draft'
  );

select has_function(
  'private',
  'enforce_ordered_purchase_recommendation_supplier_order_evidence',
  'ordered purchase recommendation supplier_order_id evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_recommendations (
      restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
      recommended_quantity, unit, reason, urgency, status, supplier_order_id
    ) values (
      'd0000000-0000-4000-8000-00000000000c',
      'd0000000-0000-4000-8000-000000000011',
      'Roma tomatoes',
      'd0000000-0000-4000-8000-000000000010',
      'Evidence Produce',
      2, 'case', 'Ordered without supplier order', 'high',
      'ordered', null
    )
  $sql$),
  'Ordered purchase recommendation supplier order is required',
  'direct purchase_recommendations insert cannot mint ordered status without supplier_order_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_recommendations (
      id, restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
      recommended_quantity, unit, reason, urgency, status, supplier_order_id
    ) values (
      'd0000000-0000-4000-8000-000000000101',
      'd0000000-0000-4000-8000-00000000000c',
      'd0000000-0000-4000-8000-000000000011',
      'Roma tomatoes',
      'd0000000-0000-4000-8000-000000000010',
      'Evidence Produce',
      2, 'case', 'Ordered with supplier order', 'high',
      'ordered', 'd0000000-0000-4000-8000-000000000201'
    )
  $sql$),
  null,
  'direct purchase_recommendations insert with supplier_order_id remains allowed for ordered status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_recommendations (
      id, restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
      recommended_quantity, unit, reason, urgency, status, supplier_order_id
    ) values (
      'd0000000-0000-4000-8000-000000000102',
      'd0000000-0000-4000-8000-00000000000c',
      'd0000000-0000-4000-8000-000000000012',
      'Basil',
      'd0000000-0000-4000-8000-000000000010',
      'Evidence Produce',
      2, 'case', 'Pending without supplier order', 'medium',
      'pending', null
    )
  $sql$),
  null,
  'direct purchase_recommendations insert can open pending without supplier_order_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_recommendations (
      id, restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
      recommended_quantity, unit, reason, urgency, status, supplier_order_id
    ) values (
      'd0000000-0000-4000-8000-000000000103',
      'd0000000-0000-4000-8000-00000000000c',
      'd0000000-0000-4000-8000-000000000013',
      'Garlic',
      'd0000000-0000-4000-8000-000000000010',
      'Evidence Produce',
      2, 'case', 'Approved without supplier order', 'medium',
      'approved', null
    )
  $sql$),
  null,
  'direct purchase_recommendations insert can open approved without supplier_order_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_recommendations (
      id, restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
      recommended_quantity, unit, reason, urgency, status, supplier_order_id
    ) values (
      'd0000000-0000-4000-8000-000000000104',
      'd0000000-0000-4000-8000-00000000000c',
      'd0000000-0000-4000-8000-000000000014',
      'Onion',
      'd0000000-0000-4000-8000-000000000010',
      'Evidence Produce',
      2, 'case', 'Dismissed without supplier order', 'low',
      'dismissed', null
    )
  $sql$),
  null,
  'direct purchase_recommendations insert can open dismissed without supplier_order_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_recommendations (
      id, restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
      recommended_quantity, unit, reason, urgency, status, supplier_order_id
    ) values (
      'd0000000-0000-4000-8000-000000000105',
      'd0000000-0000-4000-8000-00000000000c',
      'd0000000-0000-4000-8000-000000000015',
      'Parsley',
      'd0000000-0000-4000-8000-000000000010',
      'Evidence Produce',
      2, 'case', 'Approved then sent via UPDATE', 'high',
      'approved', 'd0000000-0000-4000-8000-000000000201'
    );
    update public.purchase_recommendations
    set status = 'ordered'
    where id = 'd0000000-0000-4000-8000-000000000105'
  $sql$),
  null,
  'send UPDATE to ordered with linked supplier_order_id remains allowed (INSERT-only tip)'
);

select is(
  (
    select status = 'ordered' and supplier_order_id = 'd0000000-0000-4000-8000-000000000201'
    from public.purchase_recommendations
    where id = 'd0000000-0000-4000-8000-000000000105'
  ),
  true,
  'send UPDATE keeps ordered status linked to the durable supplier order'
);

select * from finish();
rollback;
