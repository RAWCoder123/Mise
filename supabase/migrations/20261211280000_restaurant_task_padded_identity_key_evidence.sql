-- Restaurant task client_task_id / source_reference must be unpadded.
--
-- Hosted `public.create_restaurant_task` already trims `p_client_task_id` and
-- nullif-trims `p_source_reference` before insert. On current main, every other
-- insert path (service_role direct inserts, future writers) can still stamp
-- leading or trailing whitespace onto those identity columns.
--
-- Existing length(trim(...)) CHECKs accept padded non-empty values, so the
-- unique index on `(restaurant_id, client_task_id)` invents a parallel identity
-- beside the trimmed RPC row. Replay then conflicts with the hosted trim store.
-- Present `source_reference` padding invents a parallel provenance label beside
-- null / the trimmed reference.
--
-- This migration fails closed at the database boundary for every insert path
-- when `client_task_id` retains leading/trailing whitespace, or when
-- `source_reference` is present but blank after trim or padded. Blank and
-- whitespace-only `client_task_id` values remain owned by the existing length
-- CHECK. Length bounds stay with their own tips.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain normalizeCreateRestaurantTaskInput mirrors the same rejection shape.
--
-- Preserves authentication, membership role gates, tenant isolation, RLS,
-- grants/revokes, and task mutation boundaries. Nothing is relaxed.
-- Does not rewrite `create_restaurant_task`. Orthogonal to COLLATE/ASCII-C
-- restaurant_tasks pins, inventory padded identity #1382, and soft-null
-- actor/time tips.

create or replace function private.enforce_restaurant_task_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.client_task_id <> btrim(new.client_task_id) then
    raise exception
      'Restaurant task client task id must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  if new.source_reference is not null
     and (
       btrim(new.source_reference) = ''
       or new.source_reference <> btrim(new.source_reference)
     ) then
    raise exception
      'Restaurant task source reference must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists restaurant_tasks_padded_identity_key_evidence
  on public.restaurant_tasks;
create trigger restaurant_tasks_padded_identity_key_evidence
before insert on public.restaurant_tasks
for each row execute function private.enforce_restaurant_task_padded_identity_key_evidence();

revoke all on function private.enforce_restaurant_task_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_restaurant_task_padded_identity_key_evidence() is
  'Fail closed: restaurant_tasks client_task_id must equal btrim; source_reference null or trimmed non-empty.';

alter table public.restaurant_tasks
  drop constraint if exists restaurant_tasks_client_task_id_unpadded_check;
alter table public.restaurant_tasks
  add constraint restaurant_tasks_client_task_id_unpadded_check check (
    client_task_id = btrim(client_task_id)
  ) not valid;

comment on constraint restaurant_tasks_client_task_id_unpadded_check on public.restaurant_tasks is
  'client_task_id must equal btrim(client_task_id). NOT VALID skips legacy rows.';

alter table public.restaurant_tasks
  drop constraint if exists restaurant_tasks_source_reference_unpadded_check;
alter table public.restaurant_tasks
  add constraint restaurant_tasks_source_reference_unpadded_check check (
    source_reference is null
    or (
      btrim(source_reference) <> ''
      and source_reference = btrim(source_reference)
    )
  ) not valid;

comment on constraint restaurant_tasks_source_reference_unpadded_check on public.restaurant_tasks is
  'source_reference must be null or trimmed non-empty. NOT VALID skips legacy rows.';
