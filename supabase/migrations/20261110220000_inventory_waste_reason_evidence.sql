-- Waste ledger events must carry an allowlisted reason_code.
--
-- Soft-seq onto reject-future-dated ledger tip (20261110210000). Hosted
-- `public.record_inventory_event` already accepts waste for
-- owner/admin/manager/staff (staff waste roles tip). Projection subtracts waste
-- from on-hand. Without a bounded reason taxonomy, a manager or staff JWT can
-- rewrite stock under waste semantics with a missing or free-form reason that
-- cannot be compared for waste analysis or purchasing learning.
--
-- Product writers that surface waste reasons in UI stamp:
--   spoilage | prep_trim | overproduction | dropped_broken | expired | other
-- (services/domain/wasteReasonCodes.ts). Notes remain optional. This migration
-- fails closed at the database boundary for every insert path
-- (record_inventory_event, outbox, future service inserts). Receipt, count,
-- stockout, usage, adjustment, transfer, and correction keep their own evidence
-- rules.
--
-- Exact stored codes only (no case/space normalization here): miseValidation
-- normalizes operator input before submit; the trigger and NOT VALID CHECK must
-- agree on the same column value.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger and
-- the CHECK for new rows. Domain acceptInventoryEvent mirrors the same
-- rejection reasons via validateWasteEvidence.
--
-- Preserves authentication, role gates, tenant isolation, RLS, grants/revokes,
-- and append-only behavior. Nothing is relaxed. Orthogonal to waste-source
-- allowlisting, station attribution, and usage/adjustment evidence.

create or replace function private.enforce_inventory_waste_reason_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.event_type = 'waste' then
    if new.reason_code is null or pg_catalog.btrim(new.reason_code) = '' then
      raise exception
        'Inventory waste events require a reason code'
        using errcode = '22023';
    end if;
    if new.reason_code not in (
      'spoilage',
      'prep_trim',
      'overproduction',
      'dropped_broken',
      'expired',
      'other'
    ) then
      raise exception
        'Inventory waste reason code is not allowed'
        using errcode = '22023';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists inventory_events_waste_reason_evidence
  on public.inventory_events;
create trigger inventory_events_waste_reason_evidence
before insert on public.inventory_events
for each row execute function private.enforce_inventory_waste_reason_evidence();

revoke all on function private.enforce_inventory_waste_reason_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_inventory_waste_reason_evidence() is
  'Fail closed: waste inventory_events require an allowlisted reason_code matching the product waste taxonomy.';

alter table public.inventory_events
  drop constraint if exists inventory_events_waste_reason_check;
alter table public.inventory_events
  add constraint inventory_events_waste_reason_check check (
    event_type <> 'waste'
    or reason_code in (
      'spoilage',
      'prep_trim',
      'overproduction',
      'dropped_broken',
      'expired',
      'other'
    )
  ) not valid;

comment on constraint inventory_events_waste_reason_check on public.inventory_events is
  'Waste rows require an allowlisted reason_code. NOT VALID skips legacy rows.';
