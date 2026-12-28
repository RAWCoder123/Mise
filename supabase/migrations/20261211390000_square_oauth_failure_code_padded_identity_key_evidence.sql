-- square_oauth_flows.failure_code must be unpadded when non-null.
--
-- On current main, private.square_oauth_flows.failure_code is nullable text
-- bounded only by length(...) between 1 and 80. That CHECK accepts
-- leading/trailing whitespace and whitespace-only values. Hosted
-- private.gmail_safe_error_code / service_fail_square_oauth already reject
-- codes that do not match ^[a-z0-9_]{1,80}$, so the happy failure path cannot
-- stamp padding. Trusted direct inserts/updates, fixtures, and future writers
-- can still stamp padding and invent a durable OAuth failure label that no
-- longer exact-equals sibling failure labels used for audit replay,
-- filtering, reconnect classification, and operator-facing OAuth failure
-- diagnosis (including exact equality against 'superseded' when reclaiming
-- open flows).
--
-- This migration fails closed at the database boundary for every insert and
-- update path when a non-null failure_code retains leading/trailing
-- whitespace. Null remains a valid unset failure label on open and completed
-- flows. Length / ASCII / cntrl locale pins stay with their own tips
-- (including open #450 / #651). Require-on-failed stays with #1324.
-- Require failed_at on failure-coded inserts stays with #1345. Begin / fail /
-- complete RPCs are not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- existing square_oauth_flows writers. Nothing is relaxed. Soft-seq onto tip
-- #1892 (operational-issue related-entity padded). Soft additive with tip
-- Square OAuth failure evidence (#1654 / #1803 / 20261210480000), failed_at
-- evidence (#1659 / #1798 / 20261210430000), and claimed_at evidence
-- (#1657 / #1796 / 20261210410000). Soft contested: tip failure-evidence and
-- failed_at leave-alone probes that mint whitespace-only failure_code are
-- retargeted so this tip owns the exact unpadded rejection under alphabetical
-- BEFORE trigger order (failure_code_padded before failure_evidence; failed_at
-- leave-alone no longer expects unconstrained whitespace-only inserts).
-- Orthogonal to prior padded identity tips and soft additive with provider
-- failure_code locale pin #450, square_oauth_flows.failure_code cntrl locale
-- pin #651. Begin / fail / complete RPCs are not rewritten. Migration renamed
-- 20261202040000 → 20261211390000 past tip operational-issue related-entity
-- padded 20261211380000. Soft-seq ready-cut of alone-OK #1475 / draft #1421.

create or replace function private.enforce_square_oauth_failure_code_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.failure_code is not null
     and new.failure_code <> btrim(new.failure_code) then
    raise exception
      'Square OAuth failure code must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists square_oauth_flows_failure_code_padded_identity_key_evidence
  on private.square_oauth_flows;
create trigger square_oauth_flows_failure_code_padded_identity_key_evidence
before insert or update on private.square_oauth_flows
for each row execute function private.enforce_square_oauth_failure_code_padded_identity_key_evidence();

revoke all on function private.enforce_square_oauth_failure_code_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_square_oauth_failure_code_padded_identity_key_evidence() is
  'Fail closed: square_oauth_flows failure_code must equal btrim when non-null.';

alter table private.square_oauth_flows
  drop constraint if exists square_oauth_flows_failure_code_unpadded_check;
alter table private.square_oauth_flows
  add constraint square_oauth_flows_failure_code_unpadded_check check (
    failure_code is null
    or failure_code = btrim(failure_code)
  ) not valid;

comment on constraint square_oauth_flows_failure_code_unpadded_check
  on private.square_oauth_flows is
  'failure_code must equal btrim(failure_code) when non-null. NOT VALID skips legacy rows.';
