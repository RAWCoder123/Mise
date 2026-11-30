-- Supplier-order inserts that stamp a send timestamp must carry the matching
-- sender actor.
--
-- Soft status tips (#1318 / #1319) already require sent_by_user_id / sent_at
-- when status is sent / completed. They do not require sent_by_user_id
-- whenever sent_at is already stamped. Hosted mark-sent writers stamp actor
-- and time together via UPDATE. Existing fixtures either leave both null on
-- draft inserts or stamp matching pairs on attributed terminal inserts.
--
-- On current main, any INSERT that reaches the table can still mint a send
-- timestamp with a null matching actor — for example status = 'draft' with
-- sent_at set and sent_by_user_id null. That leaves a send timestamp that
-- audit analysis cannot place onto an attributable actor.
--
-- Authenticated client DML is revoked. Table-owner and SECURITY DEFINER writers
-- can still mint time-without-actor rows directly on INSERT.
--
-- This migration fails closed at the database boundary for every INSERT when a
-- send timestamp is set and the matching actor is null. Null-time inserts
-- (with or without actor) and mark-sent UPDATEs remain allowed — there is
-- intentionally no time-implies-actor CHECK, because a CHECK would expand
-- beyond this INSERT-only tip boundary. Soft CHECKs, FKs, grants/revokes,
-- tenant isolation, and RLS stay in place. Does not rewrite any supplier-order
-- writer. History is never rewritten. Nothing is relaxed.
-- Alone-OK vs tip stacks #1263–#1370, including status tips #1318/#1319 and
-- the companion actor⇒time tip #1370. Soft contested merge: those terminal
-- fixtures already stamp matching times; #1370's pgTAP assertion that
-- time-without-actor remains allowed will need updating when both tips land.

create or replace function private.enforce_supplier_order_sent_at_actor_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.sent_at is not null and new.sent_by_user_id is null then
    raise exception
      'Supplier order sender is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists supplier_orders_sent_at_actor_evidence
  on public.supplier_orders;
create trigger supplier_orders_sent_at_actor_evidence
before insert on public.supplier_orders
for each row execute function private.enforce_supplier_order_sent_at_actor_evidence();

revoke all on function private.enforce_supplier_order_sent_at_actor_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_supplier_order_sent_at_actor_evidence() is
  'Fail closed: supplier_orders INSERT requires sent_by_user_id when sent_at is set. Null-time inserts and mark-sent UPDATEs remain permitted.';
