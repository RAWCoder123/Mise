-- supplier_email_deliveries.rfc_message_id must be unpadded.
--
-- On current main, private.supplier_email_deliveries.rfc_message_id is NOT NULL
-- and bounded only by length(...) between 6 and 512 plus a cntrl CHECK (no
-- trim-equality). That CHECK accepts leading/trailing whitespace and
-- whitespace-only values of length 6–512. Hosted claim
-- (private.service_claim_supplier_email_send) validates length and control
-- characters but does not btrim before INSERT/UPDATE. Reclaim compares
-- exact inequality (`delivery.rfc_message_id <> p_rfc_message_id`), so a
-- padded stored Message-Id and a trimmed reclaim Message-Id diverge. Trusted
-- direct service_role inserts/updates, fixtures, and future writers can stamp
-- padding and invent a parallel RFC Message-Id identity beside a clean claim.
--
-- This migration fails closed at the database boundary for every insert and
-- update path when rfc_message_id retains leading/trailing whitespace. Length
-- and cntrl bounds stay with the existing CHECK / ASCII-C pins (#418 / #427).
-- Claim / finalize RPCs and Edge send are not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- Gmail send writers. Nothing is relaxed. Orthogonal to supplier_email_deliveries
-- provider_message_id padded identity tip #1400 and soft additive with RFC
-- Message-Id cntrl locale pins #418 / #427.

create or replace function private.enforce_supplier_email_delivery_rfc_message_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.rfc_message_id is distinct from btrim(new.rfc_message_id) then
    raise exception
      'Supplier email delivery RFC message id must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists supplier_email_deliveries_rfc_message_padded_identity_key_evidence
  on private.supplier_email_deliveries;
create trigger supplier_email_deliveries_rfc_message_padded_identity_key_evidence
before insert or update on private.supplier_email_deliveries
for each row execute function private.enforce_supplier_email_delivery_rfc_message_padded_identity_key_evidence();

revoke all on function private.enforce_supplier_email_delivery_rfc_message_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_supplier_email_delivery_rfc_message_padded_identity_key_evidence() is
  'Fail closed: supplier_email_deliveries rfc_message_id must equal btrim.';

alter table private.supplier_email_deliveries
  drop constraint if exists supplier_email_deliveries_rfc_message_id_unpadded_check;
alter table private.supplier_email_deliveries
  add constraint supplier_email_deliveries_rfc_message_id_unpadded_check check (
    rfc_message_id = btrim(rfc_message_id)
  ) not valid;

comment on constraint supplier_email_deliveries_rfc_message_id_unpadded_check
  on private.supplier_email_deliveries is
  'rfc_message_id must equal btrim(rfc_message_id). NOT VALID skips legacy rows.';
