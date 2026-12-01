-- supplier_email_deliveries.provider_message_id must be unpadded when non-null.
--
-- On current main, private.supplier_email_deliveries.provider_message_id is
-- nullable and bounded only by length(...) between 1 and 512 (no trim). That
-- CHECK accepts whitespace-only values and does not require trim-equality. The
-- partial unique index on provider_message_id where provider_message_id is not
-- null therefore accepts a padded twin beside an unpadded row.
--
-- Hosted Gmail finalize (private.service_complete_supplier_email_send)
-- validates length and control characters but does not btrim before UPDATE. The
-- Edge send path passes provider message ids through without trim. Trusted
-- direct service_role inserts/updates, fixtures, and future writers can still
-- stamp leading/trailing spaces and invent a parallel provider-message
-- identity. Idempotent already-sent replay and exact provider_message_id
-- duplicate protection can then miss the forged twin or collide on conflict.
--
-- This migration fails closed at the database boundary for every insert and
-- update path when a non-null provider_message_id retains leading/trailing
-- whitespace. Null remains a valid sending/failed/unknown state (sent_check
-- still requires a non-null id only when status = 'sent'). Length and cntrl
-- bounds stay with the existing CHECK / ASCII-C pin (#444). Claim / finalize
-- RPCs are not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- Gmail send writers. Nothing is relaxed. Orthogonal to supplier_orders
-- provider_message_id padded identity tip #1399 and soft additive with
-- supplier_email_deliveries provider_message_id ASCII-C cntrl pin #444.

create or replace function private.enforce_supplier_email_delivery_provider_message_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.provider_message_id is not null
     and new.provider_message_id <> btrim(new.provider_message_id) then
    raise exception
      'Supplier email delivery provider message id must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists supplier_email_deliveries_provider_message_padded_identity_key_evidence
  on private.supplier_email_deliveries;
create trigger supplier_email_deliveries_provider_message_padded_identity_key_evidence
before insert or update on private.supplier_email_deliveries
for each row execute function private.enforce_supplier_email_delivery_provider_message_padded_identity_key_evidence();

revoke all on function private.enforce_supplier_email_delivery_provider_message_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_supplier_email_delivery_provider_message_padded_identity_key_evidence() is
  'Fail closed: supplier_email_deliveries provider_message_id must equal btrim when non-null.';

alter table private.supplier_email_deliveries
  drop constraint if exists supplier_email_deliveries_provider_message_id_unpadded_check;
alter table private.supplier_email_deliveries
  add constraint supplier_email_deliveries_provider_message_id_unpadded_check check (
    provider_message_id is null
    or provider_message_id = btrim(provider_message_id)
  ) not valid;

comment on constraint supplier_email_deliveries_provider_message_id_unpadded_check
  on private.supplier_email_deliveries is
  'provider_message_id must equal btrim(provider_message_id) when non-null. NOT VALID skips legacy rows.';
