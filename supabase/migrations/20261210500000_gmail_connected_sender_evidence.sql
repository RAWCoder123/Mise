-- Connected Gmail connection inserts must carry a non-empty sender_email.
--
-- `public.restaurant_email_connections.sender_email` is nullable because
-- not_connected / needs_reauth / restricted rows legitimately leave it null.
-- Soft table constraints do not require a non-empty sender when status is
-- connected. Hosted OAuth completion stamps status=connected together with a
-- normalized sender_email on INSERT / UPSERT, and claim / supplier-send paths
-- fail closed when a connected row has a null sender — but any INSERT that
-- reaches the table can still mint connected without a sender, so Settings and
-- readiness UI can show connected without a verified address.
--
-- Authenticated client DML is revoked; service_role / SECURITY DEFINER /
-- direct INSERT paths still reach the table. Fail and disconnect writers INSERT
-- not_connected / needs_reauth / restricted with sender null.
--
-- This migration fails closed at the database boundary for every INSERT when
-- status is connected and sender_email is null or blank after trim. Non-
-- connected inserts and connected UPDATEs remain allowed — there is
-- intentionally no NOT NULL / connected-implies-sender CHECK, because a CHECK
-- would expand beyond this INSERT-only tip boundary.
--
-- Soft CHECKs, FKs, grants/revokes, tenant isolation, and RLS stay in place.
-- Does not rewrite Gmail OAuth / disconnect writers. History is never
-- rewritten. Nothing is relaxed.
-- Soft-seq of alone-OK #1660 / draft #1346 onto tip #1804. Orthogonal to tip
-- stacks through #1804 (including Gmail / Square OAuth flow evidence on
-- private.*_oauth_flows). Soft contested merge: none of today's connected
-- INSERT fixtures omit sender_email. Leave not_connected / needs_reauth /
-- restricted inserts without sender alone. Does not require last_verified_at
-- when connected (prior scout leave-alone). Migration renamed
-- 20261209160000 → 20261210500000 past tip Gmail OAuth failure_code
-- 20261210490000.

create or replace function private.enforce_gmail_connected_sender_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.status = 'connected'
    and nullif(btrim(new.sender_email), '') is null
  then
    raise exception
      'Gmail connected sender email is required'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists restaurant_email_connections_connected_sender_evidence
  on public.restaurant_email_connections;
create trigger restaurant_email_connections_connected_sender_evidence
before insert on public.restaurant_email_connections
for each row execute function private.enforce_gmail_connected_sender_evidence();

revoke all on function private.enforce_gmail_connected_sender_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_gmail_connected_sender_evidence() is
  'Fail closed: restaurant_email_connections INSERT requires a non-empty sender_email when status is connected. Non-connected inserts and connected UPDATEs remain permitted.';
