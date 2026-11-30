-- Operational finding-decision client_event_id / idempotency_key must be unpadded.
--
-- Hosted `public.record_operational_finding_decision` already trims
-- `p_client_event_id` and `p_idempotency_key` before insert. On current main,
-- every other insert path (service_role direct inserts, future writers) can
-- still stamp leading or trailing whitespace onto those identity columns.
--
-- Existing length(trim(...)) CHECKs accept padded non-empty values, so the
-- unique indexes invent a parallel identity beside the trimmed RPC row and
-- replay can conflict with the hosted trim store.
--
-- This migration fails closed at the database boundary for every insert path
-- when either identity key retains leading/trailing whitespace. Blank and
-- whitespace-only values remain owned by the existing length CHECKs. Length
-- bounds stay with their own tips.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, owner/admin/manager role gates, tenant isolation,
-- RLS, grants/revokes, and append-only mutation boundaries. Nothing is relaxed.
-- Does not rewrite `record_operational_finding_decision`. Orthogonal to
-- inventory padded identity #1382, restaurant-task padded identity #1383,
-- supplier-delivery padded identity #1384, and soft-null actor/time tips.

create or replace function private.enforce_finding_decision_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.client_event_id <> btrim(new.client_event_id) then
    raise exception
      'Finding decision client event id must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  if new.idempotency_key <> btrim(new.idempotency_key) then
    raise exception
      'Finding decision idempotency key must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists operational_finding_decisions_padded_identity_key_evidence
  on public.operational_finding_decisions;
create trigger operational_finding_decisions_padded_identity_key_evidence
before insert on public.operational_finding_decisions
for each row execute function private.enforce_finding_decision_padded_identity_key_evidence();

revoke all on function private.enforce_finding_decision_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_finding_decision_padded_identity_key_evidence() is
  'Fail closed: operational_finding_decisions client_event_id and idempotency_key must equal btrim.';

alter table public.operational_finding_decisions
  drop constraint if exists operational_finding_decisions_client_event_id_unpadded_check;
alter table public.operational_finding_decisions
  add constraint operational_finding_decisions_client_event_id_unpadded_check check (
    client_event_id = btrim(client_event_id)
  ) not valid;

comment on constraint operational_finding_decisions_client_event_id_unpadded_check
  on public.operational_finding_decisions is
  'client_event_id must equal btrim(client_event_id). NOT VALID skips legacy rows.';

alter table public.operational_finding_decisions
  drop constraint if exists operational_finding_decisions_idempotency_key_unpadded_check;
alter table public.operational_finding_decisions
  add constraint operational_finding_decisions_idempotency_key_unpadded_check check (
    idempotency_key = btrim(idempotency_key)
  ) not valid;

comment on constraint operational_finding_decisions_idempotency_key_unpadded_check
  on public.operational_finding_decisions is
  'idempotency_key must equal btrim(idempotency_key). NOT VALID skips legacy rows.';
