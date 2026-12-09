-- Gmail OAuth flow inserts that claim failure must carry failure_code.
--
-- `private.gmail_oauth_flows.failure_code` is nullable because open flows
-- (no failed_at) and successful completions (completed_at) legitimately leave
-- it null. Hosted service_fail_gmail_oauth already stamps a bounded slug into
-- failure_code when UPDATEing failed_at, but any INSERT that reaches the table
-- can still mint a failed flow with failure_code null or blank after trim.
--
-- Client and service_role DML are revoked; SECURITY DEFINER / direct INSERT
-- paths still reach the table. Begin writers INSERT open flows with failed_at
-- null until a later fail path stamps evidence.
--
-- This migration fails closed at the database boundary for every INSERT when
-- failed_at is already set and failure_code is null/blank after trim. Open /
-- completed inserts and failure UPDATEs remain allowed — there is intentionally
-- no NOT NULL / failed_at-implies-code CHECK, because a CHECK would block
-- legitimate open and completed rows.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite Gmail OAuth begin / fail / complete writers. History is
-- never rewritten. Nothing is relaxed.
-- Alone-OK vs tip stacks through #1654 / ready cuts of mise_actions failure
-- evidence (#1305 / #1647), sales_imports failure (#1322 / #1649),
-- supplier-email delivery failure (#1323 / #1652), and Square OAuth failure
-- evidence (#1324 / #1654). Begin writers INSERT open flows without failed_at
-- — no soft-seq fixture stamps required.
-- Ready re-cut of draft #1325.

create or replace function private.enforce_gmail_oauth_failure_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.failed_at is not null
    and nullif(btrim(new.failure_code), '') is null
  then
    raise exception
      'Gmail OAuth failure evidence is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists gmail_oauth_flows_failure_evidence
  on private.gmail_oauth_flows;
create trigger gmail_oauth_flows_failure_evidence
before insert on private.gmail_oauth_flows
for each row execute function private.enforce_gmail_oauth_failure_evidence();

revoke all on function private.enforce_gmail_oauth_failure_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_gmail_oauth_failure_evidence() is
  'Fail closed: gmail_oauth_flows INSERT requires a non-empty failure_code when failed_at is set. Open/completed inserts and failure UPDATEs remain permitted.';
