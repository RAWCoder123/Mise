-- Ordered purchase recommendation inserts must carry supplier_order_id.
--
-- `public.purchase_recommendations.supplier_order_id` is nullable so pending /
-- approved / dismissed rows legitimately leave it null until approve links a
-- draft supplier order. Hosted send writers never INSERT status='ordered': they
-- UPDATE approved rows that already carry supplier_order_id when the supplier
-- order is marked sent.
--
-- Soft table constraints do not require a non-null supplier order when status
-- is already ordered. Any INSERT that reaches the table can still mint
-- status='ordered' with supplier_order_id null — an ordered claim that Activity
-- / audit analysis cannot attribute to a durable supplier order.
--
-- This migration fails closed at the database boundary for every INSERT
-- (RPC writer, future service inserts, fixture paths) when status is already
-- 'ordered' and supplier_order_id is null. Pending / approved / dismissed
-- inserts and send UPDATEs remain allowed — there is intentionally no NOT NULL
-- / ordered-implies-order CHECK, so this tip stays INSERT-only and orthogonal
-- to the rejected approved-without-supplier_order_id tip.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite any approve or send writer. History is never rewritten.
-- Nothing is relaxed.

create or replace function private.enforce_ordered_purchase_recommendation_supplier_order_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status = 'ordered'
    and new.supplier_order_id is null
  then
    raise exception
      'Ordered purchase recommendation supplier order is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists purchase_recommendations_ordered_supplier_order_evidence
  on public.purchase_recommendations;
create trigger purchase_recommendations_ordered_supplier_order_evidence
before insert on public.purchase_recommendations
for each row execute function private.enforce_ordered_purchase_recommendation_supplier_order_evidence();

revoke all on function private.enforce_ordered_purchase_recommendation_supplier_order_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_ordered_purchase_recommendation_supplier_order_evidence() is
  'Fail closed: purchase_recommendations INSERT requires a non-null supplier_order_id when status is ordered. Pending/approved/dismissed inserts and send UPDATEs remain permitted.';
