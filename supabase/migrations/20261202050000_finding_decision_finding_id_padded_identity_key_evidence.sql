-- operational_finding_decisions.finding_id must be unpadded.
--
-- On current main, public.operational_finding_decisions.finding_id is NOT NULL
-- text bounded only by length(trim(...)) between 8 and 240. That CHECK
-- accepts leading/trailing whitespace around an otherwise valid finding id.
-- Hosted public.record_operational_finding_decision already trims
-- p_finding_id before insert and exact-equals the trimmed value on
-- idempotent replay (existing_decision.finding_id = trim(p_finding_id)).
-- The restaurant+finding lookup index also stores the raw column value.
--
-- Trusted direct inserts/updates, fixtures, and future writers can still
-- stamp padding and invent a durable finding identity that no longer
-- exact-equals sibling finding ids used for audit replay, filtering, and
-- manager-feedback matching.
--
-- This migration fails closed at the database boundary for every insert path
-- when finding_id retains leading/trailing whitespace. Blank /
-- short-after-trim values remain owned by the existing length CHECK. Length /
-- ASCII / cntrl locale pins stay with their own tips (including open #442).
-- Client event / idempotency padded identity stays with #1385. The record RPC
-- is not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, owner/admin/manager role gates, tenant isolation,
-- RLS, grants/revokes, and append-only mutation boundaries. Nothing is
-- relaxed. Orthogonal to finding-decision client/idempotency padded identity
-- #1385 and soft additive with finding_id locale/shape pin #442.

create or replace function private.enforce_finding_decision_finding_id_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.finding_id <> btrim(new.finding_id) then
    raise exception
      'Finding decision finding id must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists operational_finding_decisions_finding_id_padded_identity_key_evidence
  on public.operational_finding_decisions;
create trigger operational_finding_decisions_finding_id_padded_identity_key_evidence
before insert on public.operational_finding_decisions
for each row execute function private.enforce_finding_decision_finding_id_padded_identity_key_evidence();

revoke all on function private.enforce_finding_decision_finding_id_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_finding_decision_finding_id_padded_identity_key_evidence() is
  'Fail closed: operational_finding_decisions finding_id must equal btrim.';

alter table public.operational_finding_decisions
  drop constraint if exists operational_finding_decisions_finding_id_unpadded_check;
alter table public.operational_finding_decisions
  add constraint operational_finding_decisions_finding_id_unpadded_check check (
    finding_id = btrim(finding_id)
  ) not valid;

comment on constraint operational_finding_decisions_finding_id_unpadded_check
  on public.operational_finding_decisions is
  'finding_id must equal btrim(finding_id). NOT VALID skips legacy rows.';
