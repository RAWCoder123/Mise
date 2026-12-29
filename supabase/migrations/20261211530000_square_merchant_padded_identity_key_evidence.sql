-- square_credentials.merchant_id must be unpadded.
--
-- On current main, private.square_credentials.merchant_id is NOT NULL and
-- bounded only by length(...) between 1 and 128 (no trim-equality). That CHECK
-- accepts leading/trailing whitespace and whitespace-only values of length
-- 1–128. The unique index on merchant_id therefore accepts a padded twin beside
-- an unpadded OAuth-completed row.
--
-- Hosted OAuth complete (private.service_complete_square_oauth) validates length
-- but does not btrim before INSERT/UPDATE. Webhook merchant resolution
-- (private.service_resolve_square_webhook_merchant) compares exact equality
-- (`merchant_id = p_merchant_id`), so a padded stored merchant id and a trimmed
-- webhook merchant id diverge. Trusted direct service_role inserts/updates,
-- fixtures, and future writers can stamp padding and invent a parallel Square
-- merchant identity beside a clean OAuth credential. Webhook routing and
-- reconnect continuity can then miss the forged twin or collide on conflict.
--
-- This migration fails closed at the database boundary for every insert and
-- update path when merchant_id retains leading/trailing whitespace. Length
-- bounds stay with the existing CHECK / ASCII-C pins (#460 / #944). OAuth
-- complete and webhook resolve RPCs are not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- Square OAuth writers. Nothing is relaxed. Orthogonal to supplier email
-- delivery / POS sale padded identity tips #1382–#1401 and soft additive with
-- Square merchant_id locale pins #460 / #944.

create or replace function private.enforce_square_merchant_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.merchant_id is distinct from btrim(new.merchant_id) then
    raise exception
      'Square credential merchant id must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists square_credentials_merchant_padded_identity_key_evidence
  on private.square_credentials;
create trigger square_credentials_merchant_padded_identity_key_evidence
before insert or update on private.square_credentials
for each row execute function private.enforce_square_merchant_padded_identity_key_evidence();

revoke all on function private.enforce_square_merchant_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_square_merchant_padded_identity_key_evidence() is
  'Fail closed: square_credentials merchant_id must equal btrim.';

alter table private.square_credentials
  drop constraint if exists square_credentials_merchant_id_unpadded_check;
alter table private.square_credentials
  add constraint square_credentials_merchant_id_unpadded_check check (
    merchant_id = btrim(merchant_id)
  ) not valid;

comment on constraint square_credentials_merchant_id_unpadded_check
  on private.square_credentials is
  'merchant_id must equal btrim(merchant_id). NOT VALID skips legacy rows.';
