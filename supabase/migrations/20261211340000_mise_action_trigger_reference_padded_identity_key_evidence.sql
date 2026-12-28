-- mise_actions.trigger_reference must be unpadded when non-null.
--
-- On current main, public.mise_actions.trigger_reference is nullable text with
-- no shape CHECK. Leading/trailing whitespace and whitespace-only values are
-- accepted. Hosted writers stamp nullif(left(trim(p_trigger_reference), 240), '')
-- so the happy path stores a trimmed correlational trigger identity (or null
-- when unset / blank). Trusted direct inserts/updates, fixtures, and future
-- writers can still stamp padding and invent a durable trigger identity that no
-- longer exact-equals the provider event / sibling activity trigger_reference
-- used for correlation and audit replay.
--
-- This migration fails closed at the database boundary for every insert and
-- update path when a non-null trigger_reference retains leading/trailing
-- whitespace. Null remains a valid unset trigger identity. Length / ASCII /
-- cntrl locale pins stay with their own tips (including open #576).
-- Idempotency-key padding stays with #1387. Decision / failure RPCs are not
-- rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- existing mise_actions writers. Nothing is relaxed. Orthogonal to prior
-- padded identity tips #1382–#1409 (including mise_actions.idempotency_key
-- #1387) and soft additive with trigger_reference cntrl locale pin #576.

create or replace function private.enforce_mise_action_trigger_reference_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.trigger_reference is not null
     and new.trigger_reference <> btrim(new.trigger_reference) then
    raise exception
      'Mise action trigger reference must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists mise_actions_trigger_reference_padded_identity_key_evidence
  on public.mise_actions;
create trigger mise_actions_trigger_reference_padded_identity_key_evidence
before insert or update on public.mise_actions
for each row execute function private.enforce_mise_action_trigger_reference_padded_identity_key_evidence();

revoke all on function private.enforce_mise_action_trigger_reference_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_mise_action_trigger_reference_padded_identity_key_evidence() is
  'Fail closed: mise_actions trigger_reference must equal btrim when non-null.';

alter table public.mise_actions
  drop constraint if exists mise_actions_trigger_reference_unpadded_check;
alter table public.mise_actions
  add constraint mise_actions_trigger_reference_unpadded_check check (
    trigger_reference is null
    or trigger_reference = btrim(trigger_reference)
  ) not valid;

comment on constraint mise_actions_trigger_reference_unpadded_check
  on public.mise_actions is
  'trigger_reference must equal btrim(trigger_reference) when non-null. NOT VALID skips legacy rows.';
