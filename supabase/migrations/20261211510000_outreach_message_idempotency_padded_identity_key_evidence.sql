-- outreach_messages.idempotency_key must be unpadded.
--
-- On current main, public.outreach_messages.idempotency_key is NOT NULL unique
-- text with a clean column-default mint (`outreach_` + hex uuid) and no length
-- or trim CHECK. Leading/trailing whitespace and whitespace-only values are
-- therefore accepted on every explicit insert/update path. The unique
-- constraint on idempotency_key can invent a padded twin beside an unpadded
-- Resend Idempotency-Key row.
--
-- Hosted outreach-agent reads the stored key and forwards it as the Resend
-- `Idempotency-Key` header without btrim. Trusted direct service_role
-- inserts/updates, fixtures, and future writers can stamp padding and invent
-- a parallel send identity beside a clean draft/sent row. Resend send
-- dedupe and replay can then miss the forged twin or collide on conflict.
--
-- This migration fails closed at the database boundary for every insert and
-- update path when idempotency_key retains leading/trailing whitespace.
-- Length and charset bounds stay with the open ASCII-C locale pin (#471)
-- when it lands. Edge outreach-agent writers are not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- outreach send writers. Nothing is relaxed. Orthogonal to supplier email /
-- Square / POS / prior outreach padded identity tips #1382–#1403 and soft
-- additive with outreach idempotency locale pin #471.

create or replace function private.enforce_outreach_message_idempotency_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.idempotency_key <> btrim(new.idempotency_key) then
    raise exception
      'Outreach message idempotency key must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists outreach_messages_idempotency_padded_identity_key_evidence
  on public.outreach_messages;
create trigger outreach_messages_idempotency_padded_identity_key_evidence
before insert or update on public.outreach_messages
for each row execute function private.enforce_outreach_message_idempotency_padded_identity_key_evidence();

revoke all on function private.enforce_outreach_message_idempotency_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_outreach_message_idempotency_padded_identity_key_evidence() is
  'Fail closed: outreach_messages idempotency_key must equal btrim.';

alter table public.outreach_messages
  drop constraint if exists outreach_messages_idempotency_key_unpadded_check;
alter table public.outreach_messages
  add constraint outreach_messages_idempotency_key_unpadded_check check (
    idempotency_key = btrim(idempotency_key)
  ) not valid;

comment on constraint outreach_messages_idempotency_key_unpadded_check
  on public.outreach_messages is
  'idempotency_key must equal btrim(idempotency_key). NOT VALID skips legacy rows.';
