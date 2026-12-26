-- Gmail OAuth flow inserts that carry failure_code must also carry failed_at.
--
-- `private.gmail_oauth_flows.failed_at` is nullable because open flows and
-- successful completions (completed_at) legitimately leave it null. Soft table
-- constraints only forbid completed_at and failed_at together; they do not
-- require failed_at when failure_code is set. Tip #1325 / ready #1655 closes
-- null / blank failure_code when failed_at is already set. Hosted
-- service_fail_gmail_oauth stamps both fields together on UPDATE, but any
-- INSERT that reaches the table can still mint a non-empty failure_code with
-- failed_at null — a failure reason on a flow that still looks open to the
-- expiry index.
--
-- Client and service_role DML are revoked; SECURITY DEFINER / direct INSERT
-- paths still reach the table. Begin writers INSERT open flows with both
-- fields null until a later fail path stamps evidence on UPDATE.
--
-- This migration fails closed at the database boundary for every INSERT when
-- failure_code is non-empty after trim and failed_at is null. Open /
-- completed inserts without a failure_code and failure UPDATEs remain allowed
-- — there is intentionally no NOT NULL / failure_code-implies-failed_at CHECK,
-- because a CHECK would expand beyond this INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite Gmail OAuth begin / fail / complete writers. History is
-- never rewritten. Nothing is relaxed.
-- Alone-OK vs tip stacks through #1657 / ready cuts of Gmail OAuth failure
-- evidence (#1325 / #1655), Gmail OAuth claim-time evidence (#1330 / #1656),
-- and Square OAuth claim-time evidence (#1331 / #1657). Soft contested merge:
-- #1655 fixtures that mint a non-empty failure_code without failed_at (none
-- today) would need the timestamp once this lands. Soft contested merge with
-- #1656: completed_at fixture stamps claimed_at so both tips can land
-- together. Leave open / completed inserts without failure_code alone.
-- Sibling Square tip invents separately (draft #1345). Ready re-cut of draft
-- #1344.

create or replace function private.enforce_gmail_oauth_failed_at_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if nullif(btrim(new.failure_code), '') is not null
    and new.failed_at is null
  then
    raise exception
      'Gmail OAuth failure time is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists gmail_oauth_flows_failed_at_evidence
  on private.gmail_oauth_flows;
create trigger gmail_oauth_flows_failed_at_evidence
before insert on private.gmail_oauth_flows
for each row execute function private.enforce_gmail_oauth_failed_at_evidence();

revoke all on function private.enforce_gmail_oauth_failed_at_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_gmail_oauth_failed_at_evidence() is
  'Fail closed: gmail_oauth_flows INSERT requires a non-null failed_at when failure_code is non-empty after trim. Open/completed inserts without failure_code and failure UPDATEs remain permitted.';
