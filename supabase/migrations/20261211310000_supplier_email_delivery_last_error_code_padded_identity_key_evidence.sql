-- supplier_email_deliveries.last_error_code must be unpadded when non-null.
--
-- On current main, private.supplier_email_deliveries.last_error_code is
-- nullable text bounded only by length(...) between 1 and 80. That CHECK
-- accepts leading/trailing whitespace and whitespace-only values. Hosted
-- private.gmail_safe_error_code / service_fail_supplier_email_send already
-- reject codes that do not match ^[a-z0-9_]{1,80}$, so the happy failure path
-- cannot stamp padding. Trusted direct inserts/updates, fixtures, and future
-- writers can still stamp padding and invent a durable failure label that no
-- longer exact-equals sibling failure labels used for audit replay, filtering,
-- and operator-facing failure classification (including coalesce into
-- mise_actions.error_code).
--
-- This migration fails closed at the database boundary for every insert and
-- update path when a non-null last_error_code retains leading/trailing
-- whitespace. Null remains a valid unset failure label on sending/sent rows.
-- Length / ASCII / cntrl locale pins stay with their own tips (including open
-- #649). Require-on-failed/unknown stays with #1323. Provider-message and
-- rfc-message padded identity tips stay with #1400 / #1401. Fail/claim/
-- complete RPCs are not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- existing supplier_email_deliveries writers. Nothing is relaxed. Orthogonal
-- to prior padded identity tips #1382–#1418 (including
-- supplier_email_deliveries.provider_message_id #1400 and
-- supplier_email_deliveries.rfc_message_id #1401) and soft additive with
-- last_error_code cntrl locale pin #649 and require-on-failed #1323.

create or replace function private.enforce_supplier_email_delivery_last_error_code_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.last_error_code is not null
     and new.last_error_code <> btrim(new.last_error_code) then
    raise exception
      'Supplier email delivery last error code must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists supplier_email_deliveries_last_error_code_padded_identity_key_evidence
  on private.supplier_email_deliveries;
create trigger supplier_email_deliveries_last_error_code_padded_identity_key_evidence
before insert or update on private.supplier_email_deliveries
for each row execute function private.enforce_supplier_email_delivery_last_error_code_padded_identity_key_evidence();

revoke all on function private.enforce_supplier_email_delivery_last_error_code_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_supplier_email_delivery_last_error_code_padded_identity_key_evidence() is
  'Fail closed: supplier_email_deliveries last_error_code must equal btrim when non-null.';

alter table private.supplier_email_deliveries
  drop constraint if exists supplier_email_deliveries_last_error_code_unpadded_check;
alter table private.supplier_email_deliveries
  add constraint supplier_email_deliveries_last_error_code_unpadded_check check (
    last_error_code is null
    or last_error_code = btrim(last_error_code)
  ) not valid;

comment on constraint supplier_email_deliveries_last_error_code_unpadded_check
  on private.supplier_email_deliveries is
  'last_error_code must equal btrim(last_error_code) when non-null. NOT VALID skips legacy rows.';
