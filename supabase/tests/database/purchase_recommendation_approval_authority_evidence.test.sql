create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' purchase_recommendation_approval_authority_evidence.test.sql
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
  ('f1111111-1111-4111-8111-11111111111f', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'purchase-recommendation-approval-authority-evidence-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('f0000000-0000-4000-8000-00000000000f', 'Purchase Recommendation Approval Authority Evidence Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('f0000000-0000-4000-8000-00000000000f', 'f1111111-1111-4111-8111-11111111111f', 'manager', 'active');

insert into public.suppliers (id, restaurant_id, display_name, normalized_name) values
  ('f0000000-0000-4000-8000-000000000010', 'f0000000-0000-4000-8000-00000000000f', 'Authority Evidence Produce', 'authority evidence produce');

insert into public.inventory_items (
  id, restaurant_id, item_name, category, unit, current_quantity,
  par_level, reorder_threshold, estimated_unit_cost, supplier_id, supplier_name
) values
  (
    'f0000000-0000-4000-8000-000000000011',
    'f0000000-0000-4000-8000-00000000000f',
    'Roma tomatoes',
    'Produce',
    'case',
    1,
    4,
    2,
    8,
    'f0000000-0000-4000-8000-000000000010',
    'Authority Evidence Produce'
  ),
  (
    'f0000000-0000-4000-8000-000000000012',
    'f0000000-0000-4000-8000-00000000000f',
    'Basil',
    'Produce',
    'case',
    1,
    4,
    2,
    8,
    'f0000000-0000-4000-8000-000000000010',
    'Authority Evidence Produce'
  ),
  (
    'f0000000-0000-4000-8000-000000000013',
    'f0000000-0000-4000-8000-00000000000f',
    'Garlic',
    'Produce',
    'case',
    1,
    4,
    2,
    8,
    'f0000000-0000-4000-8000-000000000010',
    'Authority Evidence Produce'
  ),
  (
    'f0000000-0000-4000-8000-000000000014',
    'f0000000-0000-4000-8000-00000000000f',
    'Onion',
    'Produce',
    'case',
    1,
    4,
    2,
    8,
    'f0000000-0000-4000-8000-000000000010',
    'Authority Evidence Produce'
  ),
  (
    'f0000000-0000-4000-8000-000000000015',
    'f0000000-0000-4000-8000-00000000000f',
    'Parsley',
    'Produce',
    'case',
    1,
    4,
    2,
    8,
    'f0000000-0000-4000-8000-000000000010',
    'Authority Evidence Produce'
  ),
  (
    'f0000000-0000-4000-8000-000000000016',
    'f0000000-0000-4000-8000-00000000000f',
    'Cilantro',
    'Produce',
    'case',
    1,
    4,
    2,
    8,
    'f0000000-0000-4000-8000-000000000010',
    'Authority Evidence Produce'
  );

select has_function(
  'private',
  'enforce_purchase_recommendation_approval_authority_evidence',
  'purchase recommendation approval authority evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_recommendations (
      restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
      recommended_quantity, unit, reason, urgency, status,
      approval_evaluated_at
    ) values (
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000011',
      'Roma tomatoes',
      'f0000000-0000-4000-8000-000000000010',
      'Authority Evidence Produce',
      2, 'case', 'Evaluation time without authority on pending', 'high',
      'pending', now()
    )
  $sql$),
  'Purchase recommendation approval authority is required',
  'direct purchase_recommendations insert cannot mint approval_evaluated_at on pending without approval_authority'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_recommendations (
      restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
      recommended_quantity, unit, reason, urgency, status,
      approval_evaluated_at
    ) values (
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000012',
      'Basil',
      'f0000000-0000-4000-8000-000000000010',
      'Authority Evidence Produce',
      2, 'case', 'Evaluation time without authority on approved', 'high',
      'approved', now()
    )
  $sql$),
  'Purchase recommendation approval authority is required',
  'direct purchase_recommendations insert cannot mint approval_evaluated_at on approved without approval_authority'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_recommendations (
      id, restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
      recommended_quantity, unit, reason, urgency, status,
      approval_authority, approval_evaluated_at
    ) values (
      'f0000000-0000-4000-8000-000000000101',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000011',
      'Roma tomatoes',
      'f0000000-0000-4000-8000-000000000010',
      'Authority Evidence Produce',
      2, 'case', 'Authority with evaluation time', 'high',
      'approved',
      '{"ready":true,"version":"mise.purchase_authority.v1"}'::jsonb,
      now()
    )
  $sql$),
  null,
  'direct purchase_recommendations insert with approval_authority remains allowed when approval_evaluated_at is set'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_recommendations (
      id, restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
      recommended_quantity, unit, reason, urgency, status
    ) values (
      'f0000000-0000-4000-8000-000000000102',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000013',
      'Garlic',
      'f0000000-0000-4000-8000-000000000010',
      'Authority Evidence Produce',
      2, 'case', 'Pending without evaluation time', 'medium',
      'pending'
    )
  $sql$),
  null,
  'direct purchase_recommendations insert can open pending without approval_evaluated_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_recommendations (
      id, restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
      recommended_quantity, unit, reason, urgency, status
    ) values (
      'f0000000-0000-4000-8000-000000000103',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000014',
      'Onion',
      'f0000000-0000-4000-8000-000000000010',
      'Authority Evidence Produce',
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
      approval_evaluated_at
    ) values (
      'f0000000-0000-4000-8000-000000000104',
      'f0000000-0000-4000-8000-00000000000f',
      'f0000000-0000-4000-8000-000000000015',
      'Parsley',
      'f0000000-0000-4000-8000-000000000010',
      'Authority Evidence Produce',
      2, 'case', 'Evaluation time without authority on dismissed', 'low',
      'dismissed', now()
    )
  $sql$),
  'Purchase recommendation approval authority is required',
  'direct purchase_recommendations insert cannot mint approval_evaluated_at on dismissed without approval_authority'
);

insert into public.purchase_recommendations (
  id, restaurant_id, inventory_item_id, item_name, supplier_id, supplier_name,
  recommended_quantity, unit, reason, urgency, status
) values (
  'f0000000-0000-4000-8000-000000000105',
  'f0000000-0000-4000-8000-00000000000f',
  'f0000000-0000-4000-8000-000000000016',
  'Cilantro',
  'f0000000-0000-4000-8000-000000000010',
  'Authority Evidence Produce',
  2, 'case', 'Approve UPDATE escape', 'high',
  'pending'
);

select is(
  pg_temp.error_of($sql$
    update public.purchase_recommendations
    set status = 'approved',
      approval_evaluated_at = now(),
      approval_authority = null
    where id = 'f0000000-0000-4000-8000-000000000105'
      and status = 'pending'
  $sql$),
  null,
  'approve UPDATE without approval_authority remains allowed (INSERT-only tip)'
);

select is(
  pg_temp.error_of($sql$
    update public.purchase_recommendations
    set approval_authority = '{"ready":true,"version":"mise.purchase_authority.v1"}'::jsonb,
      approval_evaluated_at = now()
    where id = 'f0000000-0000-4000-8000-000000000105'
  $sql$),
  null,
  'approve UPDATE with approval_authority and approval_evaluated_at remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
