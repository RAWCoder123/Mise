-- Purchase recommendation inserts that stamp approval_evaluated_at must carry
-- approval_authority.
--
-- `public.purchase_recommendations.approval_authority` is nullable because
-- pending / dismissed / ordered / legacy approved rows legitimately leave it
-- null until a later approve UPDATE stamps structured authority together with
-- `approval_evaluated_at`. Soft table constraints only validate the jsonb
-- shape of `approval_authority` when the column is set; they do not require
-- `approval_authority` whenever evaluation-time evidence is already stamped.
--
-- Hosted approve writers already stamp both fields together on UPDATE into
-- `status = 'approved'`, but any INSERT that reaches the table can still mint
-- a non-null `approval_evaluated_at` with `approval_authority` null on
-- pending / approved / dismissed / ordered — an evaluation timestamp that
-- audit analysis cannot place onto structured authority evidence.
--
-- Authenticated client DML is revoked; service_role retains INSERT and can
-- still mint authority-less evaluation times directly. Recommendation writers
-- INSERT pending with both authority fields null until a later approve path
-- stamps evidence on UPDATE.
--
-- This migration fails closed at the database boundary for every INSERT when
-- approval_evaluated_at is already non-null and approval_authority is null.
-- Pending / approved / dismissed / ordered inserts without approval_evaluated_at,
-- and approve UPDATEs, remain allowed — there is intentionally no NOT NULL /
-- time-implies-authority CHECK, because a CHECK would expand beyond this
-- INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite approve / send writers. History is never rewritten.
-- Nothing is relaxed.
-- Alone-OK vs tip stacks #1263–#1365, including the companion
-- approval_authority⇒approval_evaluated_at tip (#1365) and the rejected
-- approved-without-approval_authority tip (legacy fixtures INSERT approved
-- with null authority). Soft contested merge: companion #1365 only.

create or replace function private.enforce_purchase_recommendation_approval_authority_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.approval_evaluated_at is not null
    and new.approval_authority is null
  then
    raise exception
      'Purchase recommendation approval authority is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists purchase_recommendations_approval_authority_evidence
  on public.purchase_recommendations;
create trigger purchase_recommendations_approval_authority_evidence
before insert on public.purchase_recommendations
for each row execute function private.enforce_purchase_recommendation_approval_authority_evidence();

revoke all on function private.enforce_purchase_recommendation_approval_authority_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_purchase_recommendation_approval_authority_evidence() is
  'Fail closed: purchase_recommendations INSERT requires a non-null approval_authority when approval_evaluated_at is set. Pending/approved/dismissed/ordered inserts without approval_evaluated_at and approve UPDATEs remain permitted.';
