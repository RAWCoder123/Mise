-- Manager-verified inventory density for mass↔volume (g↔ml) conversion.
-- Domain already fail-closes without verified density; this persists authority.

alter table public.inventory_items
  add column if not exists grams_per_milliliter numeric,
  add column if not exists density_verification_status text not null default 'draft',
  add column if not exists density_verified_at timestamptz,
  add column if not exists density_verified_by uuid references auth.users(id) on delete set null;

do $$
begin
  alter table public.inventory_items
    add constraint inventory_items_grams_per_milliliter_check
    check (
      grams_per_milliliter is null
      or (
        grams_per_milliliter > 0
        and grams_per_milliliter <= 100
      )
    );
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  alter table public.inventory_items
    add constraint inventory_items_density_verification_status_check
    check (density_verification_status in ('draft', 'verified', 'rejected', 'expired'));
exception
  when duplicate_object then null;
end
$$;

do $$
begin
  alter table public.inventory_items
    add constraint inventory_items_verified_density_check
    check (
      density_verification_status <> 'verified'
      or (
        grams_per_milliliter is not null
        and grams_per_milliliter > 0
        and density_verified_at is not null
      )
    );
exception
  when duplicate_object then null;
end
$$;

create or replace function private.clear_inventory_item_density_on_unit_change()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.unit is distinct from old.unit then
    new.grams_per_milliliter := null;
    new.density_verification_status := 'draft';
    new.density_verified_at := null;
    new.density_verified_by := null;
  end if;
  return new;
end;
$$;

drop trigger if exists clear_inventory_item_density_on_unit_change on public.inventory_items;
create trigger clear_inventory_item_density_on_unit_change
before update of unit on public.inventory_items
for each row execute function private.clear_inventory_item_density_on_unit_change();

create or replace function public.verify_inventory_item_density(
  p_restaurant_id uuid,
  p_inventory_item_id uuid,
  p_grams_per_milliliter numeric
)
returns public.inventory_items
language plpgsql
security definer
set search_path = ''
as $$
declare
  verified_item public.inventory_items;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if not private.has_restaurant_role(
    p_restaurant_id,
    array['owner', 'admin', 'manager']
  ) then
    raise exception 'Manager access required' using errcode = '42501';
  end if;
  if p_grams_per_milliliter is null
    or p_grams_per_milliliter <= 0
    or p_grams_per_milliliter > 100
  then
    raise exception 'Density must be a positive grams-per-milliliter value at most 100'
      using errcode = '22023';
  end if;

  select item.*
  into verified_item
  from public.inventory_items item
  where item.restaurant_id = p_restaurant_id
    and item.id = p_inventory_item_id
  for update;

  if not found then
    raise exception 'Inventory item not found for restaurant' using errcode = '23503';
  end if;

  if verified_item.canonical_unit_verification_status <> 'verified'
    or verified_item.canonical_unit is null
    or verified_item.canonical_unit not in ('g', 'ml')
  then
    raise exception 'Density verification requires a verified mass or volume canonical unit'
      using errcode = '22023';
  end if;

  update public.inventory_items item
  set
    grams_per_milliliter = p_grams_per_milliliter,
    density_verification_status = 'verified',
    density_verified_at = now(),
    density_verified_by = auth.uid(),
    last_updated = now()
  where item.restaurant_id = p_restaurant_id
    and item.id = p_inventory_item_id
  returning item.* into verified_item;

  insert into public.audit_logs (
    restaurant_id,
    actor_user_id,
    action,
    entity_table,
    entity_id,
    metadata
  )
  values (
    p_restaurant_id,
    auth.uid(),
    'inventory_item.density_verified',
    'inventory_items',
    verified_item.id,
    jsonb_build_object(
      'grams_per_milliliter', verified_item.grams_per_milliliter,
      'canonical_unit', verified_item.canonical_unit
    )
  );

  return verified_item;
end;
$$;

revoke all on function private.clear_inventory_item_density_on_unit_change()
  from public, anon, authenticated;
revoke all on function public.verify_inventory_item_density(uuid, uuid, numeric)
  from public, anon, authenticated;
grant execute on function public.verify_inventory_item_density(uuid, uuid, numeric)
  to authenticated;
