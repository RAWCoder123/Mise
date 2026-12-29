-- mise_actions.rollback_reference must be unpadded when non-null.
--
-- On current main, public.mise_actions.rollback_reference is nullable text with
-- no shape CHECK. Leading/trailing whitespace and whitespace-only values are
-- accepted. Domain markReversed stamps rollbackReference.trim() so the happy
-- path stores a trimmed rollback identity. Trusted direct inserts/updates,
-- fixtures, and future writers can still stamp padding and invent a durable
-- rollback identity that no longer exact-equals the reversal evidence /
-- correlational rollback reference used for audit replay.
--
-- This migration fails closed at the database boundary for every insert and
-- update path when a non-null rollback_reference retains leading/trailing
-- whitespace. Null remains a valid unset rollback identity. Length / ASCII /
-- cntrl locale pins stay with their own tips (including open #578). Reversed-
-- without-evidence stays with #1306. Decision / failure RPCs are not
-- rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- existing mise_actions writers. Nothing is relaxed. Orthogonal to prior
-- padded identity tips #1382–#1410 (including mise_actions.idempotency_key
-- #1387 and mise_actions.trigger_reference #1410) and soft additive with
-- rollback_reference cntrl locale pin #578 and rollback evidence #1306.

create or replace function private.enforce_mise_action_rollback_reference_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.rollback_reference is not null
     and new.rollback_reference <> btrim(new.rollback_reference) then
    raise exception
      'Mise action rollback reference must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists mise_actions_rollback_reference_padded_identity_key_evidence
  on public.mise_actions;
create trigger mise_actions_rollback_reference_padded_identity_key_evidence
before insert or update on public.mise_actions
for each row execute function private.enforce_mise_action_rollback_reference_padded_identity_key_evidence();

revoke all on function private.enforce_mise_action_rollback_reference_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_mise_action_rollback_reference_padded_identity_key_evidence() is
  'Fail closed: mise_actions rollback_reference must equal btrim when non-null.';

alter table public.mise_actions
  drop constraint if exists mise_actions_rollback_reference_unpadded_check;
alter table public.mise_actions
  add constraint mise_actions_rollback_reference_unpadded_check check (
    rollback_reference is null
    or rollback_reference = btrim(rollback_reference)
  ) not valid;

comment on constraint mise_actions_rollback_reference_unpadded_check
  on public.mise_actions is
  'rollback_reference must equal btrim(rollback_reference) when non-null. NOT VALID skips legacy rows.';
