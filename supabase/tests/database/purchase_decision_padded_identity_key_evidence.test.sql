create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' purchase_decision_padded_identity_key_evidence.test.sql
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
  ('e1111111-1111-4111-8111-11111111111e', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'padded-purchase-decision-identity-manager@mise.test',
   crypt('password', gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now());

insert into public.restaurants (id, name, cuisine_type, timezone) values
  ('e0000000-0000-4000-8000-00000000000e', 'Padded Purchase Decision Identity Kitchen', 'Cafe', 'UTC');

insert into public.restaurant_memberships (restaurant_id, user_id, role, status) values
  ('e0000000-0000-4000-8000-00000000000e', 'e1111111-1111-4111-8111-11111111111e', 'manager', 'active');

select has_function(
  'private',
  'enforce_purchase_decision_padded_identity_key_evidence',
  'padded purchase decision identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_decision_events (
      restaurant_id, actor_user_id, actor_role, decision_type,
      purchase_recommendation_id, inventory_item_id, supplier_id,
      recommendation_source, recommendation_unit, recommended_quantity,
      chosen_quantity, canonical_unit, canonical_quantity_per_unit,
      recommended_canonical_quantity, chosen_canonical_quantity,
      quantity_delta, quantity_ratio, context_evidence, source_event_key,
      occurred_at
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'e1111111-1111-4111-8111-11111111111e', 'manager', 'approve',
      'e0000000-0000-4000-8000-000000000401',
      'e0000000-0000-4000-8000-000000000201',
      'e0000000-0000-4000-8000-000000000101',
      'mise_rules', 'case', 4, 4, 'each', 12, 48, 48, 0, 1, '{}'::jsonb,
      '  audit_log:e0000000-0000-4000-8000-000000000501  ',
      '2026-12-01T00:00:00Z'
    )
  $sql$),
  'Purchase decision source event key must be non-blank and unpadded',
  'direct insert rejects padded source_event_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_decision_events (
      restaurant_id, actor_user_id, actor_role, decision_type,
      purchase_recommendation_id, inventory_item_id, supplier_id,
      recommendation_source, recommendation_unit, recommended_quantity,
      chosen_quantity, canonical_unit, canonical_quantity_per_unit,
      recommended_canonical_quantity, chosen_canonical_quantity,
      quantity_delta, quantity_ratio, context_evidence, source_event_key,
      occurred_at
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'e1111111-1111-4111-8111-11111111111e', 'manager', 'approve',
      'e0000000-0000-4000-8000-000000000402',
      'e0000000-0000-4000-8000-000000000202',
      'e0000000-0000-4000-8000-000000000102',
      'mise_rules', 'case', 4, 4, 'each', 12, 48, 48, 0, 1, '{}'::jsonb,
      E'\taudit_log:e0000000-0000-4000-8000-000000000502\n',
      '2026-12-01T00:01:00Z'
    )
  $sql$),
  'Purchase decision source event key must be non-blank and unpadded',
  'direct insert rejects tab/newline-padded source_event_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_decision_events (
      restaurant_id, actor_user_id, actor_role, decision_type,
      purchase_recommendation_id, inventory_item_id, supplier_id,
      recommendation_source, recommendation_unit, recommended_quantity,
      chosen_quantity, canonical_unit, canonical_quantity_per_unit,
      recommended_canonical_quantity, chosen_canonical_quantity,
      quantity_delta, quantity_ratio, context_evidence, source_event_key,
      occurred_at
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'e1111111-1111-4111-8111-11111111111e', 'manager', 'approve',
      'e0000000-0000-4000-8000-000000000403',
      'e0000000-0000-4000-8000-000000000203',
      'e0000000-0000-4000-8000-000000000103',
      'mise_rules', 'case', 4, 4, 'each', 12, 48, 48, 0, 1, '{}'::jsonb,
      'audit_log:e0000000-0000-4000-8000-000000000503',
      '2026-12-01T00:02:00Z'
    )
  $sql$),
  null,
  'direct insert accepts trimmed identity keys'
);

select is(
  (select source_event_key from public.purchase_decision_events
    where source_event_key = 'audit_log:e0000000-0000-4000-8000-000000000503'),
  'audit_log:e0000000-0000-4000-8000-000000000503',
  'trimmed source_event_key is stored unchanged'
);

select is(
  (select decision_type from public.purchase_decision_events
    where source_event_key = 'audit_log:e0000000-0000-4000-8000-000000000503'),
  'approve',
  'trimmed identity row retains decision_type'
);

select is(
  pg_temp.error_of($sql$
    insert into public.purchase_decision_events (
      restaurant_id, actor_user_id, actor_role, decision_type,
      purchase_recommendation_id, inventory_item_id, supplier_id,
      recommendation_source, recommendation_unit, recommended_quantity,
      chosen_quantity, canonical_unit, canonical_quantity_per_unit,
      recommended_canonical_quantity, chosen_canonical_quantity,
      quantity_delta, quantity_ratio, context_evidence, source_event_key,
      occurred_at
    ) values (
      'e0000000-0000-4000-8000-00000000000e',
      'e1111111-1111-4111-8111-11111111111e', 'manager', 'approve',
      'e0000000-0000-4000-8000-000000000404',
      'e0000000-0000-4000-8000-000000000204',
      'e0000000-0000-4000-8000-000000000104',
      'mise_rules', 'case', 4, 4, 'each', 12, 48, 48, 0, 1, '{}'::jsonb,
      '  audit_log:e0000000-0000-4000-8000-000000000503  ',
      '2026-12-01T00:03:00Z'
    )
  $sql$),
  'Purchase decision source event key must be non-blank and unpadded',
  'padded twin of an existing trimmed key is rejected by shape, not uniqueness'
);

select is(
  (select count(*)::integer from public.purchase_decision_events
    where restaurant_id = 'e0000000-0000-4000-8000-00000000000e'
      and btrim(source_event_key) = 'audit_log:e0000000-0000-4000-8000-000000000503'),
  1,
  'only the trimmed identity exists after padded twin is rejected'
);

select * from finish();
rollback;
