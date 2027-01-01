-- MISE-005C: pin rename_supplier admission control-character checks to COLLATE "C".
--
-- Soft-seq onto tip stack past MISE-005B supplier-name locale pin
-- (20261211760000). Migration timestamp 20261203152000 → 20261211770000.
--
-- MISE-005B pins discovery normalize + create_supplier + the suppliers CHECK.
-- rename_supplier still evaluated [[:cntrl:]] under the database LC_CTYPE, so a
-- rename could admit or reject differently than storage after a dump/restore
-- onto a different locale. Pin the admission class test the same way create
-- already does under 005B: (value collate "C") ~ '[[:cntrl:]]'.
--
-- Soft additive with tip durable supplier identity and MISE-005B locale pins.
-- Does not rewrite normalize helpers, create_supplier, or MISE-005D canonical
-- unit helpers. Demo TypeScript already rejects ASCII controls.

create or replace function public.rename_supplier(
  p_restaurant_id uuid,
  p_supplier_id uuid,
  p_display_name text
)
returns public.suppliers
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor_user_id uuid := auth.uid();
  canonical_name text := private.normalize_supplier_display_name(p_display_name);
  supplier_row public.suppliers%rowtype;
  previous_name text;
begin
  if actor_user_id is null or not private.has_restaurant_role(
    p_restaurant_id, array['owner', 'admin', 'manager']
  ) then
    raise exception 'Not authorized for this restaurant' using errcode = '42501';
  end if;
  if canonical_name is null or pg_catalog.length(canonical_name) > 160
    or (coalesce(p_display_name, '') collate "C") ~ '[[:cntrl:]]'
  then
    raise exception 'Supplier name must be between 1 and 160 characters without control characters'
      using errcode = '22023';
  end if;

  perform private.lock_supplier_authority(p_restaurant_id, p_supplier_id);
  select * into supplier_row from public.suppliers supplier
  where supplier.restaurant_id = p_restaurant_id and supplier.id = p_supplier_id
  for update;
  if not found then raise exception 'Supplier not found' using errcode = 'P0002'; end if;
  previous_name := supplier_row.display_name;
  if previous_name = canonical_name then return supplier_row; end if;

  -- Match the claim lock order before changing any reviewed presentation.
  perform 1 from public.mise_actions action
  where action.restaurant_id = p_restaurant_id
    and action.idempotency_key in (
      select pg_catalog.format('send_supplier_order:%s', orders.id)
      from public.supplier_orders orders
      where orders.restaurant_id = p_restaurant_id
        and orders.supplier_id = p_supplier_id
        and orders.status = 'draft'
    )
  order by action.id for update;
  perform 1 from public.supplier_orders orders
  where orders.restaurant_id = p_restaurant_id
    and orders.supplier_id = p_supplier_id
    and orders.status = 'draft'
  order by orders.id for update;
  perform 1 from private.supplier_email_deliveries delivery
  where delivery.restaurant_id = p_restaurant_id
    and exists (
      select 1 from public.supplier_orders orders
      where orders.restaurant_id = delivery.restaurant_id
        and orders.id = delivery.supplier_order_id
        and orders.supplier_id = p_supplier_id
    )
  order by delivery.id for update;

  update public.suppliers supplier
  set display_name = canonical_name,
    normalized_name = private.normalize_supplier_name(canonical_name)
  where supplier.restaurant_id = p_restaurant_id and supplier.id = p_supplier_id
  returning * into supplier_row;

  -- Current catalog/recipient presentation follows the rename. Inventory's
  -- old supplier_name remains a display snapshot so identity-only rename does
  -- not spuriously advance purchasing planning evidence.
  update public.supplier_recipients recipient
  set supplier_name = canonical_name
  where recipient.restaurant_id = p_restaurant_id
    and recipient.supplier_id = p_supplier_id;

  update public.purchase_recommendations recommendation
  set supplier_name = canonical_name
  where recommendation.restaurant_id = p_restaurant_id
    and recommendation.supplier_id = p_supplier_id
    and recommendation.status <> 'ordered'
    and (
      recommendation.supplier_order_id is null
      or not exists (
        select 1 from private.supplier_email_deliveries delivery
        where delivery.restaurant_id = recommendation.restaurant_id
          and delivery.supplier_order_id = recommendation.supplier_order_id
          and delivery.status in ('sending', 'unknown')
      )
    );

  update public.supplier_orders orders
  set supplier_name = canonical_name
  where orders.restaurant_id = p_restaurant_id
    and orders.supplier_id = p_supplier_id
    and orders.status = 'draft'
    and not exists (
      select 1 from private.supplier_email_deliveries delivery
      where delivery.restaurant_id = orders.restaurant_id
        and delivery.supplier_order_id = orders.id
        and delivery.status in ('sending', 'unknown')
    );
  update public.supplier_orders orders
  set order_message = private.build_supplier_order_message(
    p_restaurant_id, orders.id, orders.supplier_name, orders.operator_note
  )
  where orders.restaurant_id = p_restaurant_id
    and orders.supplier_id = p_supplier_id
    and orders.status = 'draft'
    and not exists (
      select 1 from private.supplier_email_deliveries delivery
      where delivery.restaurant_id = orders.restaurant_id
        and delivery.supplier_order_id = orders.id
        and delivery.status in ('sending', 'unknown')
    );

  update private.supplier_email_deliveries delivery
  set external_identity_changed_during_claim = true,
    updated_at = pg_catalog.now()
  where delivery.restaurant_id = p_restaurant_id
    and delivery.status in ('sending', 'unknown')
    and exists (
      select 1 from public.supplier_orders orders
      where orders.restaurant_id = delivery.restaurant_id
        and orders.id = delivery.supplier_order_id
        and orders.supplier_id = p_supplier_id
    );

  insert into public.audit_logs (
    restaurant_id, actor_user_id, action, entity_table, entity_id, metadata
  ) values (
    p_restaurant_id, actor_user_id, 'supplier_renamed', 'suppliers', p_supplier_id,
    pg_catalog.jsonb_build_object(
      'supplier_id', p_supplier_id,
      'previous_display_name', previous_name,
      'display_name', canonical_name
    )
  );
  return supplier_row;
exception when unique_violation then
  raise exception 'A supplier with this exact normalized name already exists'
    using errcode = '23505';
end;
$$;

revoke all on function public.rename_supplier(uuid, uuid, text)
from public, anon, authenticated, service_role;
grant execute on function public.rename_supplier(uuid, uuid, text)
to authenticated;
