-- Fail closed forged Mise-attributed inventory ledger sources.
--
-- `public.record_inventory_event` accepted any trimmed `p_source` (1–80 chars).
-- Activity capture treated `source like 'mise%'` as actor_type = mise. No
-- production inventory writer stamps that prefix, so an authenticated
-- owner/admin/manager could append a ledger row with `source = 'mise_auto'`
-- (or any mise* label), move on-hand, and make Activity look system-authored.
--
-- A BEFORE INSERT trigger covers every authenticated write path:
-- record_inventory_event, outbox replay, and any future SECURITY DEFINER caller
-- that preserves auth.uid(). Fixture seeds that insert while auth.uid() is null
-- remain unchanged. Activity attribution is also corrected so leftover fixture
-- mise-* labels cannot impersonate Mise when an actor_user_id is present.
--
-- Soft-seq: recreates private.capture_inventory_event_activity_v2 from the tip
-- storage-location body (station-transfer activity copy preserved) and only
-- changes actor_type to follow actor_user_id.
--
-- Preserves auth, role gates, tenant isolation, RLS, grants, and append-only
-- behavior. Nothing is relaxed.

create or replace function private.reject_forged_mise_attributed_inventory_source()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is not null
    and lower(btrim(coalesce(new.source, ''))) like 'mise%'
  then
    raise exception
      'Inventory event source cannot claim Mise attribution'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists reject_forged_mise_attributed_inventory_source
  on public.inventory_events;
create trigger reject_forged_mise_attributed_inventory_source
before insert on public.inventory_events
for each row execute function private.reject_forged_mise_attributed_inventory_source();

revoke all on function private.reject_forged_mise_attributed_inventory_source()
  from public, anon, authenticated, service_role;

comment on function private.reject_forged_mise_attributed_inventory_source() is
  'Rejects authenticated inventory_events inserts whose source starts with mise, so a manager JWT cannot forge Mise-attributed Activity while moving on-hand.';

-- Defense in depth: inventory Activity actor_type follows the acting user, not a
-- client-controlled source prefix. System rows without an actor remain mise.
-- Soft-seq retains tip transfer activity handling from 20261105010000.
create or replace function private.capture_inventory_event_activity_v2()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  event_type text;
  event_category text := 'inventory';
  event_title text;
  event_summary text;
  event_attention boolean := false;
  event_autonomy smallint := 1;
  recent_waste_days integer := 0;
  from_name text;
  to_name text;
  moved_qty text;
begin
  if new.event_type = 'receipt' and new.source = 'supplier_delivery' then
    return new;
  end if;

  if new.event_type = 'transfer' then
    from_name := coalesce(nullif(new.metadata->>'from_storage_location_name', ''), 'source');
    to_name := coalesce(nullif(new.metadata->>'to_storage_location_name', ''), 'destination');
    moved_qty := nullif(btrim(coalesce(new.metadata->>'quantity_moved', '')), '');
    event_type := 'inventory_transfer_recorded';
    event_category := 'inventory';
    event_title := 'Stock transferred between stations';
    event_summary := format(
      '%s moved from %s to %s.',
      coalesce(moved_qty, 'Stock'),
      from_name,
      to_name
    );
    event_attention := false;
    event_autonomy := 1;
  elsif new.event_type = 'waste' then
    select count(distinct (waste_event.effective_at at time zone restaurant.timezone)::date)
    into recent_waste_days
    from public.inventory_events waste_event
    join public.restaurants restaurant
      on restaurant.id = waste_event.restaurant_id
    where waste_event.restaurant_id = new.restaurant_id
      and waste_event.inventory_item_id = new.inventory_item_id
      and waste_event.event_type = 'waste'
      and (waste_event.effective_at at time zone restaurant.timezone)::date
        >= (new.effective_at at time zone restaurant.timezone)::date - 6
      and (waste_event.effective_at at time zone restaurant.timezone)::date
        <= (new.effective_at at time zone restaurant.timezone)::date
      and not exists (
        select 1
        from public.inventory_events correction
        where correction.restaurant_id = waste_event.restaurant_id
          and correction.event_type = 'correction'
          and correction.supersedes_event_id = waste_event.id
      );
    event_type := 'waste_analysis_completed';
    event_category := 'waste';
    event_attention := recent_waste_days >= 2;
    event_autonomy := 2;
    event_title := case
      when event_attention then 'Waste pattern needs review'
      else 'Waste recorded and analyzed'
    end;
    event_summary := format(
      '%s %s was recorded as waste%s.',
      new.quantity,
      new.canonical_unit,
      case
        when event_attention then format(' across %s recent operating days', recent_waste_days)
        else ''
      end
    );
  else
    event_type := case
      when new.event_type = 'count' then 'inventory_count_recorded'
      when new.event_type = 'receipt' then 'delivery_logged'
      when new.event_type = 'stockout' then 'inventory_risk_detected'
      else 'forecast_updated'
    end;
    event_title := case
      when new.event_type = 'count' then 'Inventory count recorded'
      when new.event_type = 'receipt' then 'Delivery quantity recorded'
      when new.event_type = 'stockout' then 'Stockout recorded'
      else 'Inventory quantity updated'
    end;
    event_summary := format('%s %s inventory event recorded.', new.quantity, new.canonical_unit);
    event_attention := new.event_type = 'stockout';
    event_autonomy := case when new.event_type in ('usage', 'adjustment') then 4 else 1 end;
  end if;

  perform private.append_activity_event(
    new.restaurant_id,
    event_type,
    event_category,
    event_title,
    event_summary,
    new.effective_at,
    'mise',
    case when new.actor_user_id is null then 'mise' else 'user' end,
    new.actor_user_id,
    new.event_type,
    new.inventory_item_id::text,
    jsonb_build_array(jsonb_build_object(
      'type', 'inventory_event',
      'id', new.id,
      'summary', format('%s %s via %s', new.quantity, new.canonical_unit, new.source),
      'observedAt', new.effective_at
    )),
    array['mise', 'inventory', new.source]::text[],
    null,
    null,
    event_autonomy,
    null,
    'completed',
    event_attention,
    null,
    'inventory_item',
    new.inventory_item_id::text,
    coalesce(new.metadata->>'sequenceId', format('inventory-item:%s', new.inventory_item_id)),
    null,
    null,
    format('inventory_event:%s', new.id),
    jsonb_build_object(
      'inventoryItemId', new.inventory_item_id,
      'eventType', new.event_type,
      'quantity', new.quantity,
      'canonicalUnit', new.canonical_unit,
      'sourceReference', new.source_reference,
      'quantityMoved', new.metadata->>'quantity_moved',
      'fromStorageLocationId', new.metadata->>'from_storage_location_id',
      'toStorageLocationId', new.metadata->>'to_storage_location_id',
      'recentWasteDays', case when new.event_type = 'waste' then recent_waste_days else null end
    ),
    null,
    null,
    null
  );
  return new;
end;
$$;


revoke all on function private.capture_inventory_event_activity_v2()
  from public, anon, authenticated;

comment on function private.capture_inventory_event_activity_v2() is
  'Maps authoritative inventory events to idempotent operator activity; actor_type follows actor_user_id, never a client-controlled mise* source prefix. Preserves tip station-transfer activity copy.';
