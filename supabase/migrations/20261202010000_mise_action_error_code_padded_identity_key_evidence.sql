-- mise_actions.error_code must be unpadded when non-null.
--
-- On current main, public.mise_actions.error_code is nullable text with
-- no shape CHECK. Leading/trailing whitespace and whitespace-only values are
-- accepted. Hosted private.service_record_mise_action_failure already rejects
-- codes that do not match ^[a-z0-9_]{1,80}$, so the happy failure path cannot
-- stamp padding. Trusted direct inserts/updates, fixtures, and future writers
-- can still stamp padding and invent a durable failure label that no longer
-- exact-equals sibling failure labels used for audit replay, filtering, and
-- operator-facing failure classification.
--
-- This migration fails closed at the database boundary for every insert and
-- update path when a non-null error_code retains leading/trailing
-- whitespace. Null remains a valid unset failure label. Length / ASCII /
-- cntrl locale pins stay with their own tips (including open #441 / #449).
-- Idempotency-key padding stays with #1387. Trigger-reference padding stays
-- with #1410. Rollback-reference padding stays with #1411. Decision / failure
-- RPCs are not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- existing mise_actions writers. Nothing is relaxed. Orthogonal to prior
-- padded identity tips #1382–#1417 (including mise_actions.idempotency_key
-- #1387, mise_actions.trigger_reference #1410, mise_actions.rollback_reference
-- #1411, and activity_events.error_code #1417) and soft additive with
-- mise_actions.error_code COLLATE C pins #441 / #449 and failure evidence
-- #1305.

create or replace function private.enforce_mise_action_error_code_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.error_code is not null
     and new.error_code <> btrim(new.error_code) then
    raise exception
      'Mise action error code must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists mise_actions_error_code_padded_identity_key_evidence
  on public.mise_actions;
create trigger mise_actions_error_code_padded_identity_key_evidence
before insert or update on public.mise_actions
for each row execute function private.enforce_mise_action_error_code_padded_identity_key_evidence();

revoke all on function private.enforce_mise_action_error_code_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_mise_action_error_code_padded_identity_key_evidence() is
  'Fail closed: mise_actions error_code must equal btrim when non-null.';

alter table public.mise_actions
  drop constraint if exists mise_actions_error_code_unpadded_check;
alter table public.mise_actions
  add constraint mise_actions_error_code_unpadded_check check (
    error_code is null
    or error_code = btrim(error_code)
  ) not valid;

comment on constraint mise_actions_error_code_unpadded_check
  on public.mise_actions is
  'error_code must equal btrim(error_code) when non-null. NOT VALID skips legacy rows.';
