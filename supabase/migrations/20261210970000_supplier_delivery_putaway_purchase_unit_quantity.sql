-- Soft-seq tip stamp for supplier-delivery canonical receipt conversion.
--
-- Receive lines are purchase-unit amounts (inventory_items.unit). The tip putaway
-- wrapper historically divided those amounts by canonical_quantity_per_unit,
-- which matched the pre-conversion name_base bug (both under-credited by the
-- same factor). After 20261210960000 converts ledger receipts to canonical
-- quantities so projection restores native on-hand, putaway must apply the
-- purchase-unit net directly or station balances stay wrong while on-hand is
-- correct.
--
-- Replaces only the outer public.record_supplier_delivery putaway wrapper from
-- 20261105020000. Does not rewrite name_base, history, or station helpers.

create or replace function public.record_supplier_delivery(
  p_restaurant_id uuid,
  p_supplier_order_id uuid,
  p_client_delivery_id text,
  p_received_at timestamptz,
  p_lines jsonb,
  p_invoice_total numeric default null,
  p_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  base_result jsonb;
  delivery_id uuid;
  delivery_line jsonb;
  line_number integer := 0;
  inventory_item_id uuid;
  substitution_item_id uuid;
  received_quantity numeric;
  damaged_quantity numeric;
  line_canonical_unit text;
  storage_location_id uuid;
  main_location public.storage_locations%rowtype;
  target_location public.storage_locations%rowtype;
  item_row public.inventory_items%rowtype;
  native_quantity numeric;
  putaway_quantity numeric;
begin
  if auth.uid() is null
    or not private.has_restaurant_role(
      p_restaurant_id, array['owner', 'admin', 'manager']
    )
  then
    raise exception 'Manager access required' using errcode = '42501';
  end if;

  base_result := public.record_supplier_delivery_pre_station_putaway(
    p_restaurant_id,
    p_supplier_order_id,
    p_client_delivery_id,
    p_received_at,
    p_lines,
    p_invoice_total,
    p_notes
  );

  if coalesce(base_result->>'outcome', '') <> 'applied' then
    return base_result;
  end if;

  begin
    delivery_id := (base_result->'delivery'->>'id')::uuid;
  exception when others then
    delivery_id := null;
  end;
  if delivery_id is null then
    return base_result;
  end if;

  main_location := private.ensure_main_storage_location(p_restaurant_id);

  for delivery_line in select value from jsonb_array_elements(p_lines)
  loop
    line_number := line_number + 1;
    begin
      inventory_item_id := (delivery_line->>'inventoryItemId')::uuid;
      substitution_item_id := nullif(delivery_line->>'substitutionInventoryItemId', '')::uuid;
      received_quantity := (delivery_line->>'receivedQuantity')::numeric;
      damaged_quantity := coalesce(nullif(delivery_line->>'damagedQuantity', '')::numeric, 0);
      line_canonical_unit := delivery_line->>'canonicalUnit';
      storage_location_id := nullif(btrim(coalesce(delivery_line->>'storageLocationId', '')), '')::uuid;
    exception when others then
      raise exception 'Delivery line % is invalid', line_number using errcode = '22023';
    end;

    -- Purchase-unit net (same unit as inventory_items.current_quantity).
    putaway_quantity := greatest(0, coalesce(received_quantity, 0) - coalesce(damaged_quantity, 0));
    if putaway_quantity <= 0 then
      continue;
    end if;

    if storage_location_id is null then
      target_location := main_location;
    else
      select * into target_location
      from public.storage_locations
      where restaurant_id = p_restaurant_id
        and id = storage_location_id
        and is_active = true
      for update;
      if not found then
        raise exception 'Storage location not found' using errcode = '22023';
      end if;
    end if;

    select * into item_row
    from public.inventory_items
    where restaurant_id = p_restaurant_id
      and id = coalesce(substitution_item_id, inventory_item_id)
    for update;
    if not found then
      raise exception 'Delivery line item not found' using errcode = 'P0002';
    end if;
    if item_row.canonical_quantity_per_unit is null
      or item_row.canonical_quantity_per_unit <= 0
      or item_row.canonical_unit is distinct from line_canonical_unit
    then
      raise exception 'Delivery line canonical unit is not verified' using errcode = '22023';
    end if;

    native_quantity := putaway_quantity;

    perform private.apply_inventory_receive_putaway(
      p_restaurant_id,
      item_row.id,
      target_location.id,
      native_quantity
    );
  end loop;

  return base_result;
end;
$$;

revoke all on function public.record_supplier_delivery(
  uuid, uuid, text, timestamptz, jsonb, numeric, text
) from public, anon, authenticated, service_role;
grant execute on function public.record_supplier_delivery(
  uuid, uuid, text, timestamptz, jsonb, numeric, text
) to authenticated;

comment on function public.record_supplier_delivery(
  uuid, uuid, text, timestamptz, jsonb, numeric, text
) is
  'Records a supplier delivery and puts purchase-unit received stock away to each line storageLocationId. Line quantities stay purchase-unit; ledger conversion lives in record_supplier_delivery_mise_003b_name_base.';
