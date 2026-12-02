-- mise_actions.trigger_type must be unpadded when non-null.
--
-- On current main, public.mise_actions.trigger_type is nullable text with no
-- shape CHECK. Leading/trailing whitespace and whitespace-only values are
-- accepted. Hosted writers stamp unpadded correlational trigger classes such as
-- 'supplier_order_drafted', so the happy path stores a trimmed trigger identity
-- (or null when unset). Trusted direct inserts/updates, fixtures, and future
-- writers can still stamp padding and invent a durable trigger identity that no
-- longer exact-equals sibling activity_events.trigger_type / operating-plan
-- correlation used for audit replay and filtering.
--
-- This migration fails closed at the database boundary for every insert and
-- update path when a non-null trigger_type retains leading/trailing
-- whitespace. Null remains a valid unset trigger identity. Length / ASCII /
-- cntrl locale pins stay with their own tips (including open #577).
-- Idempotency-key and trigger_reference padding stay with #1387 / #1410.
-- Decision / failure RPCs are not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- existing mise_actions writers. Nothing is relaxed. Orthogonal to prior
-- padded identity tips #1382–#1425 (including mise_actions.idempotency_key
-- #1387 and trigger_reference #1410) and soft additive with trigger_type cntrl
-- locale pin #577. Does not require trigger_type (null remains valid).

create or replace function private.enforce_mise_action_trigger_type_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.trigger_type is not null
     and new.trigger_type <> btrim(new.trigger_type) then
    raise exception
      'Mise action trigger type must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists mise_actions_trigger_type_padded_identity_key_evidence
  on public.mise_actions;
create trigger mise_actions_trigger_type_padded_identity_key_evidence
before insert or update on public.mise_actions
for each row execute function private.enforce_mise_action_trigger_type_padded_identity_key_evidence();

revoke all on function private.enforce_mise_action_trigger_type_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_mise_action_trigger_type_padded_identity_key_evidence() is
  'Fail closed: mise_actions trigger_type must equal btrim when non-null.';

alter table public.mise_actions
  drop constraint if exists mise_actions_trigger_type_unpadded_check;
alter table public.mise_actions
  add constraint mise_actions_trigger_type_unpadded_check check (
    trigger_type is null
    or trigger_type = btrim(trigger_type)
  ) not valid;

comment on constraint mise_actions_trigger_type_unpadded_check
  on public.mise_actions is
  'trigger_type must equal btrim(trigger_type) when non-null. NOT VALID skips legacy rows.';
