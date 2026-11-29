create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' purchase_recommendation_approval_evaluated_at_evidence.test.sql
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
   'authenticated', 'authenticated', 'purchase-recommendation-approval-evaluated-at-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('e0000000-0000-4000-8000-00000000000e', 'Purchase Recommendation Approval Evaluated At Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('e0000000-0000-4000-8000-00000000000e', 'e1111111-1111-4111-8111-11111111111e', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('e0000000-0000-4000-8000-000000000010', 'e0000000-0000-4000-8000-00000000000e', 'Evidence Produce', 'evidence produce');

insert into public.inventory_items (
  id, restaurant_id, item_name, category, unit, current_quantity,
  par_level, reorder_threshold, estimated_unit_cost, supplier_id, supplier_name
) values
  (
    'e0000000-0000-4000-8000-000000000011',
    'e0000000-0000-4000-8000-00000000000e',
    'Roma tomatoes',
    'Produce',
    'case',
    1,
    4,
    2,
    8,
    'e0000000-0000-4000-8000-000000000010',
    'Evidence Produce'
  ),
  (
    'e0000000-0000-4000-8000-000000000012',
    'e0000000-0000-4000-8000-00000000000e',
    'Basil',
    'Produce',
    'case',
    1,
    4,
    2,
    8,
    'e0000000-0000-4000-8000-000000000010',
    'Evidence Produce'
  ),
  (
    'e0000000-0000-4000-8000-000000000013',
    'e0000000-0000-4000-8000-00000000000e',
    'Garlic',
    'Produce',
    'case',
    1,
    4,
    2,
    8,
    'e0000000-0000-4000-8000-000000000010',
    'Evidence Produce'
  ),
  (
    'e0000000-0000-4000-8000-000000000014',
    'e0000000-0000-4000-8000-00000000000e',
    'Onion',
    'Produce',
    'case',
    1,
    4,
    2,
    8,
    'e0000000-0000-4000-8000-000000000010',
    'Evidence Produce'
  ),
  (
    'e0000000-0000-4000-8000-000000000015',
    'e0000000-0000-4000-8000-00000000000e',
    'Parsley',
    'Produce',
    'case',
    1,
    4,
    2,
    8,
    'e0000000-0000-4000-8000-000000000010',
    'Evidence Produce'
  ),
  (
    'e0000000-0000-4000-8000-000000000016',
    'e0000000-0000-4000-8000-00000000000e',
    'Cilantro',
    'Produce',
    'case',
    1,
    4,
    2,
    8,
    'e0000000-0000-4000-8000-000000000010',
    'Evidence Produce'
  );

select has_function(
  'private',
  'enforce_purchase_recommendation_approval_evaluated_at_evidence',
  'purchase recommendation approval evaluated_at evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_recommendations (
      restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
      recommended_quantity, unit, reason, urgency, status,
      approval_authority
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000011',
      'Roma tomatoes',
      'e0000000-0000-4000-8000-000000000010',
      'Evidence Produce',
      2, 'case', 'Authority without evaluation time on pending', 'high',
      'pending', '{"ready":true,"version":"mise.purchase_authority.v1"}'::jsonb
    )
  $sql$),
  'Purchase recommendation approval evaluation time is required',
  'direct purchase_recommendations insert cannot mint approval_authority on pending without approval_evaluated_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_recommendations (
      restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
      recommended_quantity, unit, reason, urgency, status,
      approval_authority
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000012',
      'Basil',
      'e0000000-0000-4000-8000-000000000010',
      'Evidence Produce',
      2, 'case', 'Authority without evaluation time on approved', 'high',
      'approved', '{"ready":true,"version":"mise.purchase_authority.v1"}'::jsonb
    )
  $sql$),
  'Purchase recommendation approval evaluation time is required',
  'direct purchase_recommendations insert cannot mint approval_authority on approved without approval_evaluated_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_recommendations (
      id, restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
      recommended_quantity, unit, reason, urgency, status,
      approval_authority, approval_evaluated_at
    ) values (
      'e0000000-0000-4000-8000-000000000101',
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000011',
      'Roma tomatoes',
      'e0000000-0000-4000-8000-000000000010',
      'Evidence Produce',
      2, 'case', 'Authority with evaluation time', 'high',
      'approved',
      '{"ready":true,"version":"mise.purchase_authority.v1"}'::jsonb,
      now()
    )
  $sql$),
  null,
  'direct purchase_recommendations insert with approval_evaluated_at remains allowed when approval_authority is set'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_recommendations (
      id, restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
      recommended_quantity, unit, reason, urgency, status
    ) values (
      'e0000000-0000-4000-8000-000000000102',
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000013',
      'Garlic',
      'e0000000-0000-4000-8000-000000000010',
      'Evidence Produce',
      2, 'case', 'Pending without authority', 'medium',
      'pending'
    )
  $sql$),
  null,
  'direct purchase_recommendations insert can open pending without approval_authority'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_recommendations (
      id, restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
      recommended_quantity, unit, reason, urgency, status
    ) values (
      'e0000000-0000-4000-8000-000000000103',
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000014',
      'Onion',
      'e0000000-0000-4000-8000-000000000010',
      'Evidence Produce',
      2, 'case', 'Legacy approved without authority', 'medium',
      'approved'
    )
  $sql$),
  null,
  'direct purchase_recommendations insert can open approved without approval_authority'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_recommendations (
      id, restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
      recommended_quantity, unit, reason, urgency, status,
      approval_authority
    ) values (
      'e0000000-0000-4000-8000-000000000104',
      'e0000000-0000-4000-8000-00000000000e',
      'e0000000-0000-4000-8000-000000000015',
      'Parsley',
      'e0000000-0000-4000-8000-000000000010',
      'Evidence Produce',
      2, 'case', 'Authority without evaluation time on dismissed', 'low',
      'dismissed', '{"ready":true,"version":"mise.purchase_authority.v1"}'::jsonb
    )
  $sql$),
  'Purchase recommendation approval evaluation time is required',
  'direct purchase_recommendations insert cannot mint approval_authority on dismissed without approval_evaluated_at'
);

insert into public.purchase_recommendations (
  id, restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
  recommended_quantity, unit, reason, urgency, status
) values (
  'e0000000-0000-4000-8000-000000000105',
  'e0000000-0000-4000-8000-00000000000e',
  'e0000000-0000-4000-8000-000000000016',
  'Cilantro',
  'e0000000-0000-4000-8000-000000000010',
  'Evidence Produce',
  2, 'case', 'Approve UPDATE escape', 'high',
  'pending'
);

select is(
  pg_temp.error_of($sql$
    update public.purchase_recommendations
    set status = 'approved',
      approval_authority = '{"ready":true,"version":"mise.purchase_authority.v1"}'::jsonb,
      approval_evaluated_at = null
    where id = 'e0000000-0000-4000-8000-000000000105'
      and status = 'pending'
  $sql$),
  null,
  'approve UPDATE without approval_evaluated_at remains allowed (INSERT-only tip)'
);

select is(
  pg_temp.error_of($sql$
    update public.purchase_recommendations
    set approval_authority = '{"ready":true,"version":"mise.purchase_authority.v1"}'::jsonb,
      approval_evaluated_at = now()
    where id = 'e0000000-0000-4000-8000-000000000105'
  $sql$),
  null,
  'approve UPDATE with approval_authority and approval_evaluated_at remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
