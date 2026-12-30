-- Supplier-order inserts that stamp a sender actor must carry the matching
-- send timestamp.
--
-- Soft status tips (#1318 / #1319) already require sent_by_user_id / sent_at
-- when status is sent / completed. They do not require sent_at whenever
-- sent_by_user_id is already stamped. Hosted mark-sent writers stamp actor
-- and time together via UPDATE. Existing fixtures either leave both null on
-- draft inserts or stamp matching pairs on attributed terminal inserts.
--
-- On current main, any INSERT that reaches the table can still mint a sender
-- actor with a null matching timestamp — for example status = 'draft' with
-- sent_by_user_id set and sent_at null. That leaves an attributed send stamp
-- that audit analysis cannot place onto a time.
--
-- Authenticated client DML is revoked. Table-owner and SECURITY DEFINER writers
-- can still mint actor-without-time rows directly on INSERT.
--
-- This migration fails closed at the database boundary for every INSERT when a
-- sender actor is set and the matching timestamp is null. Null-actor inserts
-- and mark-sent UPDATEs remain allowed — there is intentionally no
-- actor-implies-time CHECK, because a CHECK would expand beyond this
-- INSERT-only tip boundary. Soft CHECKs, FKs, grants/revokes, tenant
-- isolation, and RLS stay in place. Does not rewrite any supplier-order
-- writer. History is never rewritten. Nothing is relaxed. Soft-seq onto tip
-- stacks including status tips #1318/#1319 and companion time⇒actor tip
-- #1371 / soft-seq #1918. Soft contested merge: those terminal fixtures
-- already stamp matching times. With both pairing tips on the stack, dual
-- leave-alone soft-nulls become tip-coexistence fail expectations.

create or replace function private.enforce_supplier_order_sent_by_time_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.sent_by_user_id is not null and new.sent_at is null then
    raise exception
      'Supplier order send time is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists supplier_orders_sent_by_time_evidence
  on public.supplier_orders;
create trigger supplier_orders_sent_by_time_evidence
before insert on public.supplier_orders
for each row execute function private.enforce_supplier_order_sent_by_time_evidence();

revoke all on function private.enforce_supplier_order_sent_by_time_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_supplier_order_sent_by_time_evidence() is
  'Fail closed: supplier_orders INSERT requires sent_at when sent_by_user_id is set. Null-actor inserts and mark-sent UPDATEs remain permitted.';
