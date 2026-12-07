-- MISE-005B: pin supplier display/normalized names to one locale.
--
-- MISE-005A fixed normalize_purchase_item_key for the same reason. These two
-- helpers back the suppliers CHECK and UNIQUE(restaurant_id, normalized_name)
-- constraints. lower() and [[:space:]]/[[:cntrl:]] depend on LC_CTYPE, and this
-- cluster runs libc en_US.UTF-8. A glibc or ICU change that moved the
-- recomputed normalized_name would make pg_dump/restore abort on rows the
-- source accepted. normalized_name is a discovery key, not runtime purchasing
-- authority, but a failed restore still strands the durable supplier catalog.
--
-- Accents are folded with the existing MISE-005A Latin map before any case
-- change, then every case change and class test is pinned to COLLATE "C".
-- Display names keep their accents for operators; only the discovery key folds.

alter table public.suppliers drop constraint if exists suppliers_display_name_check;

create or replace function private.normalize_supplier_display_name(p_name text)
returns text
language sql
immutable
security invoker
set search_path = ''
as $$
  -- NBSP is folded explicitly because [[:space:]] under COLLATE "C" is ASCII
  -- whitespace only. Invoice and HTML-derived supplier names often carry NBSP.
  select nullif(
    pg_catalog.btrim(
      pg_catalog.regexp_replace(
        pg_catalog.replace(p_name, U&'\00A0', ' ') collate "C",
        '[[:space:]]+',
        ' ',
        'g'
      )
    ),
    ''
  );
$$;

create or replace function private.normalize_supplier_name(p_name text)
returns text
language sql
immutable
security invoker
set search_path = ''
as $$
  select nullif(
    pg_catalog.btrim(
      pg_catalog.regexp_replace(
        pg_catalog.lower(
          private.fold_purchase_line_accents(
            private.normalize_supplier_display_name(p_name)
          ) collate "C"
        ) collate "C",
        '[[:space:]]+',
        ' ',
        'g'
      )
    ),
    ''
  );
$$;

revoke all on function private.normalize_supplier_display_name(text)
from public, anon, authenticated, service_role;
revoke all on function private.normalize_supplier_name(text)
from public, anon, authenticated, service_role;

comment on function private.normalize_supplier_display_name(text) is
  'Locale-pinned supplier display normalize: NBSP to space, ASCII whitespace collapse, trim. Preserves accents and case.';
comment on function private.normalize_supplier_name(text) is
  'Locale-pinned supplier discovery key: display normalize, Latin accent fold, COLLATE "C" lower and whitespace. Not purchasing authority.';
comment on column public.suppliers.normalized_name is
  'Deterministic setup/backfill and duplicate-discovery key only, locale-pinned by MISE-005B. Runtime authority must use supplier id.';

-- Fail closed when accent folding would collapse two existing suppliers onto
-- one discovery key. Merging identities silently would rewrite authority
-- history; a founder must reconcile the duplicates first.
do $$
declare
  collision_count integer;
begin
  select count(*)::integer into collision_count
  from (
    select
      supplier.restaurant_id,
      private.normalize_supplier_name(supplier.display_name) as discovery_key
    from public.suppliers supplier
    where private.normalize_supplier_name(supplier.display_name) is not null
    group by 1, 2
    having count(*) > 1
  ) collisions;

  if collision_count > 0 then
    raise exception
      'MISE-005B refused to pin supplier names: % normalized-key collision(s) after locale fold. Reconcile duplicate suppliers before applying.'
      , collision_count
      using errcode = '23505';
  end if;
end
$$;

-- Expressions read the pre-update row, so both columns see the original
-- display_name. normalize_supplier_name re-runs display normalize internally.
update public.suppliers supplier
set
  display_name = private.normalize_supplier_display_name(supplier.display_name),
  normalized_name = private.normalize_supplier_name(supplier.display_name)
where supplier.display_name is distinct from private.normalize_supplier_display_name(supplier.display_name)
   or supplier.normalized_name is distinct from private.normalize_supplier_name(supplier.display_name);

alter table public.suppliers
  add constraint suppliers_display_name_check check (
    pg_catalog.length(display_name) between 1 and 160
    and display_name = private.normalize_supplier_display_name(display_name)
    and (display_name collate "C") !~ '[[:cntrl:]]'
    and normalized_name = private.normalize_supplier_name(display_name)
  );

create or replace function public.create_supplier(
  p_restaurant_id uuid,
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

  insert into public.suppliers (restaurant_id, display_name, normalized_name)
  values (p_restaurant_id, canonical_name, private.normalize_supplier_name(canonical_name))
  returning * into supplier_row;

  insert into public.audit_logs (
    restaurant_id, actor_user_id, action, entity_table, entity_id, metadata
  ) values (
    p_restaurant_id, actor_user_id, 'supplier_created', 'suppliers', supplier_row.id,
    pg_catalog.jsonb_build_object(
      'supplier_id', supplier_row.id,
      'display_name', supplier_row.display_name
    )
  );
  return supplier_row;
exception when unique_violation then
  raise exception 'A supplier with this exact normalized name already exists'
    using errcode = '23505';
end;
$$;

revoke all on function public.create_supplier(uuid, text)
from public, anon, authenticated, service_role;
grant execute on function public.create_supplier(uuid, text) to authenticated;
