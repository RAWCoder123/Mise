-- Recalculation-run cycle_key / idempotency_key must be unpadded.
--
-- Hosted `public.record_recalculation_run` already trims both identity keys
-- before insert. On current main, every other insert path (service_role direct
-- inserts, future writers) can still stamp leading or trailing whitespace onto
-- those NOT NULL identity columns.
--
-- Existing length(trim(...)) CHECKs accept padded non-empty values, so the
-- unique index on `(restaurant_id, idempotency_key)` invents a parallel
-- identity beside the trimmed RPC row. Replay then conflicts with the hosted
-- trim store, and padded cycle_key values invent a parallel correlation
-- identity for the same attempt family.
--
-- This migration fails closed at the database boundary for every insert path
-- when either identity key retains leading/trailing whitespace. Blank and
-- whitespace-only values remain owned by the existing length CHECKs. Length
-- bounds and ASCII/COLLATE pins stay with their own tips.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and
-- append-only recording through the RPC. Nothing is relaxed. Does not rewrite
-- `record_recalculation_run`. Orthogonal to inventory padded identity #1382,
-- restaurant-task padded identity #1383, supplier-delivery padded identity
-- #1384, finding-decision padded identity #1385, activity-event padded
-- identity #1386, mise-action padded identity #1387, action-outcome padded
-- identity #1388, supplier-confirmation padded identity #1389, restaurant-
-- memory padded identity #1390, operational-issue padded identity #1391,
-- soft-null actor/time tips, and recalculation_runs key COLLATE C pin #452
-- (soft additive).

create or replace function private.enforce_recalculation_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.cycle_key <> btrim(new.cycle_key) then
    raise exception
      'Recalculation run cycle key must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  if new.idempotency_key <> btrim(new.idempotency_key) then
    raise exception
      'Recalculation run idempotency key must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists recalculation_runs_padded_identity_key_evidence
  on public.recalculation_runs;
create trigger recalculation_runs_padded_identity_key_evidence
before insert on public.recalculation_runs
for each row execute function private.enforce_recalculation_padded_identity_key_evidence();

revoke all on function private.enforce_recalculation_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_recalculation_padded_identity_key_evidence() is
  'Fail closed: recalculation_runs cycle_key and idempotency_key must equal btrim.';

alter table public.recalculation_runs
  drop constraint if exists recalculation_runs_cycle_key_unpadded_check;
alter table public.recalculation_runs
  add constraint recalculation_runs_cycle_key_unpadded_check check (
    cycle_key = btrim(cycle_key)
  ) not valid;

comment on constraint recalculation_runs_cycle_key_unpadded_check
  on public.recalculation_runs is
  'cycle_key must equal btrim(cycle_key). NOT VALID skips legacy rows.';

alter table public.recalculation_runs
  drop constraint if exists recalculation_runs_idempotency_key_unpadded_check;
alter table public.recalculation_runs
  add constraint recalculation_runs_idempotency_key_unpadded_check check (
    idempotency_key = btrim(idempotency_key)
  ) not valid;

comment on constraint recalculation_runs_idempotency_key_unpadded_check
  on public.recalculation_runs is
  'idempotency_key must equal btrim(idempotency_key). NOT VALID skips legacy rows.';
