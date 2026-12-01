-- Purchase-decision source_event_key must be unpadded.
--
-- Hosted writers already mint unpadded keys such as
-- 'audit_log:' || source_audit_log_id::text. On current main, every other
-- insert path (trusted direct inserts, future writers, compensation callers
-- that pass an explicit key) can still stamp leading or trailing whitespace
-- onto that NOT NULL identity column.
--
-- The existing length(...) CHECK does not trim, so padded non-empty values
-- pass and the unique index on (restaurant_id, source_event_key) invents a
-- parallel identity beside the unpadded hosted row. Replay then conflicts
-- with the hosted store, and pattern/learning joins that assume one audit
-- identity can see a forged twin.
--
-- This migration fails closed at the database boundary for every insert path
-- when the identity key retains leading/trailing whitespace. Blank and
-- whitespace-only values remain owned by the existing length CHECK. Length
-- bounds and ASCII/COLLATE pins stay with their own tips (#451).
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts are still enforced by the BEFORE INSERT trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and
-- append-only recording through the mature approve/dismiss/undo/exclude
-- RPCs. Nothing is relaxed. Does not rewrite
-- private.record_purchase_decision_base_event,
-- private.record_purchase_decision_compensation, or the public decision RPCs.
-- Orthogonal to inventory padded identity #1382, restaurant-task #1383,
-- supplier-delivery #1384, finding-decision #1385, activity-event #1386,
-- mise-action #1387, action-outcome #1388, supplier-confirmation #1389,
-- restaurant-memory #1390, operational-issue #1391, recalculation #1392,
-- soft-null actor/time tips, purchase-decision actor_user_id require #1293,
-- and source_event_key COLLATE C pin #451 (soft additive).

create or replace function private.enforce_purchase_decision_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.source_event_key <> btrim(new.source_event_key) then
    raise exception
      'Purchase decision source event key must be non-blank and unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists purchase_decision_events_padded_identity_key_evidence
  on public.purchase_decision_events;
create trigger purchase_decision_events_padded_identity_key_evidence
before insert on public.purchase_decision_events
for each row execute function private.enforce_purchase_decision_padded_identity_key_evidence();

revoke all on function private.enforce_purchase_decision_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_purchase_decision_padded_identity_key_evidence() is
  'Fail closed: purchase_decision_events source_event_key must equal btrim.';

alter table public.purchase_decision_events
  drop constraint if exists purchase_decision_events_source_event_key_unpadded_check;
alter table public.purchase_decision_events
  add constraint purchase_decision_events_source_event_key_unpadded_check check (
    source_event_key = btrim(source_event_key)
  ) not valid;

comment on constraint purchase_decision_events_source_event_key_unpadded_check
  on public.purchase_decision_events is
  'source_event_key must equal btrim(source_event_key). NOT VALID skips legacy rows.';
