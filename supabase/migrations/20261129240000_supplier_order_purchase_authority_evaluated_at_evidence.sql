-- Supplier order inserts that stamp non-empty purchase_authority must carry
-- purchase_authority_evaluated_at.
--
-- `public.supplier_orders.purchase_authority` is NOT NULL with default `{}`
-- because draft orders legitimately open with an empty authority map until a
-- later approve path merges per-recommendation authority. Soft table
-- constraints only validate the jsonb object shape / size; they do not require
-- `purchase_authority_evaluated_at` whenever authority content is already
-- stamped.
--
-- Hosted approve writers INSERT a new draft with `purchase_authority = '{}'`
-- and a non-null `purchase_authority_evaluated_at`, then UPDATE the same row to
-- merge non-empty per-line authority together with the same evaluation time.
-- Existing fixtures INSERT draft / sent / completed rows with the empty
-- default and null evaluation time.
--
-- On current main, any INSERT that reaches the table can still mint a
-- non-empty `purchase_authority` object with `purchase_authority_evaluated_at`
-- null — authority content that audit analysis cannot place onto an evaluation
-- time.
--
-- Authenticated client DML is revoked, and MISE-003B also revoked service_role
-- INSERT/UPDATE/DELETE on supplier_orders. Table-owner and SECURITY DEFINER
-- writers can still mint timeless non-empty authority content directly on
-- INSERT.
--
-- This migration fails closed at the database boundary for every INSERT when
-- purchase_authority is already a non-empty jsonb object and
-- purchase_authority_evaluated_at is null. Empty `{}` inserts (with or without
-- evaluation time) and approve UPDATEs remain allowed — there is intentionally
-- no empty-implies-time CHECK, because a CHECK would expand beyond this
-- INSERT-only tip boundary. The reverse tip (evaluation time ⇒ non-empty
-- authority) is rejected because it would break the hosted approve INSERT that
-- intentionally opens with `{}` plus evaluated_at.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite approve / send writers. History is never rewritten.
-- Nothing is relaxed.
-- Alone-OK vs tip stacks #1263–#1366, including purchase-recommendation
-- approval dual tips (#1365/#1366) and supplier_orders sent_at / sent_by tips
-- (#1318/#1319). Soft contested merge: none.

create or replace function private.enforce_supplier_order_purchase_authority_evaluated_at_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.purchase_authority <> '{}'::jsonb
    and new.purchase_authority_evaluated_at is null
  then
    raise exception
      'Supplier order purchase authority evaluation time is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists supplier_orders_purchase_authority_evaluated_at_evidence
  on public.supplier_orders;
create trigger supplier_orders_purchase_authority_evaluated_at_evidence
before insert on public.supplier_orders
for each row execute function private.enforce_supplier_order_purchase_authority_evaluated_at_evidence();

revoke all on function private.enforce_supplier_order_purchase_authority_evaluated_at_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_supplier_order_purchase_authority_evaluated_at_evidence() is
  'Fail closed: supplier_orders INSERT requires a non-null purchase_authority_evaluated_at when purchase_authority is a non-empty jsonb object. Empty {} inserts (with or without evaluation time) and approve UPDATEs remain permitted.';
