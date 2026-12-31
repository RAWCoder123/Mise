-- pos_integrations.sync_cursor must be unpadded when non-null.
--
-- On current main, public.pos_integrations.sync_cursor is nullable text with no
-- shape CHECK. Leading/trailing whitespace and whitespace-only values are
-- accepted. Hosted Square sync writers stamp
-- nullif(left(coalesce(p_sync_cursor, ''), 500), '') without btrim, so a padded
-- provider cursor can be stored as a durable resume token that no longer
-- exact-equals the provider's trimmed cursor on the next sync. Edge
-- sync-pos-sales / square-webhooks currently forward null and do not rewrite
-- the cursor. Trusted direct service_role inserts/updates, fixtures, and future
-- writers can still stamp padding and invent a resume token that diverges from
-- the provider cursor used for exact-equality sync continuation.
--
-- This migration fails closed at the database boundary for every insert and
-- update path when a non-null sync_cursor retains leading/trailing whitespace.
-- Null remains a valid not-yet-synced / disconnect-cleared state. Length
-- truncation stays with the hosted writers; ASCII-class / locale pins stay with
-- open tip #476. Sync RPCs and Edge writers are not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- Square sync writers. Nothing is relaxed. Orthogonal to prior padded identity
-- tips #1382–#1407 and soft additive with sync_cursor writer locale pin #476.

create or replace function private.enforce_pos_integration_sync_cursor_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.sync_cursor is not null
     and new.sync_cursor <> btrim(new.sync_cursor) then
    raise exception
      'POS integration sync cursor must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists pos_integrations_sync_cursor_padded_identity_key_evidence
  on public.pos_integrations;
create trigger pos_integrations_sync_cursor_padded_identity_key_evidence
before insert or update on public.pos_integrations
for each row execute function private.enforce_pos_integration_sync_cursor_padded_identity_key_evidence();

revoke all on function private.enforce_pos_integration_sync_cursor_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_pos_integration_sync_cursor_padded_identity_key_evidence() is
  'Fail closed: pos_integrations sync_cursor must equal btrim when non-null.';

alter table public.pos_integrations
  drop constraint if exists pos_integrations_sync_cursor_unpadded_check;
alter table public.pos_integrations
  add constraint pos_integrations_sync_cursor_unpadded_check check (
    sync_cursor is null
    or sync_cursor = btrim(sync_cursor)
  ) not valid;

comment on constraint pos_integrations_sync_cursor_unpadded_check
  on public.pos_integrations is
  'sync_cursor must equal btrim(sync_cursor) when non-null. NOT VALID skips legacy rows.';
