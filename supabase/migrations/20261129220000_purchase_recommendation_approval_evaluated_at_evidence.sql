-- Purchase recommendation inserts that stamp approval_authority must carry
-- approval_evaluated_at.
--
-- `public.purchase_recommendations.approval_evaluated_at` is nullable because
-- pending / dismissed / ordered / legacy approved rows legitimately leave it
-- null until a later approve UPDATE stamps evaluation time together with
-- `approval_authority`. Soft table constraints only validate the jsonb shape
-- of `approval_authority` when the column is set; they do not require
-- `approval_evaluated_at` whenever authority evidence is already stamped.
--
-- Hosted approve writers already stamp both fields together on UPDATE into
-- `status = 'approved'`, but any INSERT that reaches the table can still mint
-- a non-null `approval_authority` with `approval_evaluated_at` null on
-- pending / approved / dismissed / ordered — authority evidence that audit
-- analysis cannot place onto an evaluation time.
--
-- Authenticated client DML is revoked; service_role retains INSERT and can
-- still mint timeless approval authority directly. Recommendation writers
-- INSERT pending with both authority fields null until a later approve path
-- stamps evidence on UPDATE.
--
-- This migration fails closed at the database boundary for every INSERT when
-- approval_authority is already non-null and approval_evaluated_at is null.
-- Pending / approved / dismissed / ordered inserts without approval_authority,
-- and approve UPDATEs, remain allowed — there is intentionally no NOT NULL /
-- authority-implies-time CHECK, because a CHECK would expand beyond this
-- INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite approve / send writers. History is never rewritten.
-- Nothing is relaxed.
-- Alone-OK vs tip stacks #1263–#1364, including ordered supplier_order_id
-- (#1363) and the rejected approved-without-approval_authority tip (legacy
-- fixtures INSERT approved with null authority). Soft contested merge: none.

create or replace function private.enforce_purchase_recommendation_approval_evaluated_at_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.approval_authority is not null
    and new.approval_evaluated_at is null
  then
    raise exception
      'Purchase recommendation approval evaluation time is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists purchase_recommendations_approval_evaluated_at_evidence
  on public.purchase_recommendations;
create trigger purchase_recommendations_approval_evaluated_at_evidence
before insert on public.purchase_recommendations
for each row execute function private.enforce_purchase_recommendation_approval_evaluated_at_evidence();

revoke all on function private.enforce_purchase_recommendation_approval_evaluated_at_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_purchase_recommendation_approval_evaluated_at_evidence() is
  'Fail closed: purchase_recommendations INSERT requires a non-null approval_evaluated_at when approval_authority is set. Pending/approved/dismissed/ordered inserts without approval_authority and approve UPDATEs remain permitted.';
