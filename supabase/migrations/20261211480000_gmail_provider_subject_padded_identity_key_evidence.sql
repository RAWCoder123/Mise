-- gmail_credentials.provider_subject must be unpadded.
--
-- On current main, private.gmail_credentials.provider_subject is NOT NULL and
-- bounded only by length(...) between 1 and 255 (no trim-equality). That CHECK
-- accepts leading/trailing whitespace and whitespace-only values of length
-- 1–255. restaurant_id is unique (one credential per restaurant), so this is a
-- weaker invent than a globally unique twin, but padded values still corrupt
-- the durable Google account identity bound 1:1 to a restaurant Gmail
-- credential for supplier-email send, reconnect continuity, and exact-equality
-- audit of the OAuth subject.
--
-- Hosted OAuth complete (private.service_complete_gmail_oauth) validates length
-- but does not btrim before INSERT/UPDATE. Edge gmail-oauth-callback reads
-- Google `sub` through stringField without trimming and forwards it as
-- p_provider_subject. Trusted direct service_role inserts/updates, fixtures,
-- and future writers can stamp padding and store a provider_subject that no
-- longer matches Google's trimmed subject or a later reconnect payload.
--
-- This migration fails closed at the database boundary for every insert and
-- update path when provider_subject retains leading/trailing whitespace.
-- Length / ASCII-class bounds stay with the open locale pin (#464) when it
-- lands. OAuth complete and Edge gmail-oauth-callback / _shared/gmail writers
-- are not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- Gmail OAuth writers. Nothing is relaxed. Orthogonal to prior padded identity
-- tips #1382–#1406 and soft additive with Gmail provider_subject locale pin
-- #464.

create or replace function private.enforce_gmail_provider_subject_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.provider_subject is distinct from btrim(new.provider_subject) then
    raise exception
      'Gmail credential provider subject must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists gmail_credentials_provider_subject_padded_identity_key_evidence
  on private.gmail_credentials;
create trigger gmail_credentials_provider_subject_padded_identity_key_evidence
before insert or update on private.gmail_credentials
for each row execute function private.enforce_gmail_provider_subject_padded_identity_key_evidence();

revoke all on function private.enforce_gmail_provider_subject_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_gmail_provider_subject_padded_identity_key_evidence() is
  'Fail closed: gmail_credentials provider_subject must equal btrim.';

alter table private.gmail_credentials
  drop constraint if exists gmail_credentials_provider_subject_unpadded_check;
alter table private.gmail_credentials
  add constraint gmail_credentials_provider_subject_unpadded_check check (
    provider_subject = btrim(provider_subject)
  ) not valid;

comment on constraint gmail_credentials_provider_subject_unpadded_check
  on private.gmail_credentials is
  'provider_subject must equal btrim(provider_subject). NOT VALID skips legacy rows.';
