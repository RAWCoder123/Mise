-- pos_integrations.external_location_id must be unpadded when non-null.
--
-- On current main, public.pos_integrations.external_location_id is nullable
-- text with no shape CHECK. Leading/trailing whitespace and whitespace-only
-- values are accepted. Hosted Square OAuth complete stamps
-- nullif(trim(coalesce(p_external_location_id, '')), '') so the happy path
-- stores a trimmed primary location snapshot (or null when disconnected /
-- blank). Trusted direct service_role inserts/updates, fixtures, and future
-- writers can still stamp padding and invent a durable primary POS location
-- identity that no longer exact-equals the provider location id / sibling
-- pos_locations.external_location_id used for catalog mapping and sale
-- resolution.
--
-- This migration fails closed at the database boundary for every insert and
-- update path when a non-null external_location_id retains leading/trailing
-- whitespace. Null remains a valid disconnected / unset primary location
-- snapshot. Length / ASCII-class locale pins stay with open tip #466. OAuth
-- complete and sync RPCs are not rewritten.
--
-- NOT VALID CHECKs skip validating any pre-existing rows so history is never
-- rewritten; new inserts and updates are still enforced by the BEFORE trigger.
-- Domain validators mirror the same rejection shape.
--
-- Preserves authentication, tenant isolation, RLS, grants/revokes, and the
-- Square OAuth writers. Nothing is relaxed. Orthogonal to prior padded
-- identity tips #1382–#1408 (including pos_locations.external_location_id
-- #1394 and pos_integrations.sync_cursor #1408) and soft additive with
-- external_location_id locale pin #466.

create or replace function private.enforce_pos_integration_external_location_id_padded_identity_key_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.external_location_id is not null
     and new.external_location_id <> btrim(new.external_location_id) then
    raise exception
      'POS integration external location id must be unpadded'
      using errcode = '22023';
  end if;

  return new;
end;
$$;

drop trigger if exists pos_integrations_external_location_id_padded_identity_key_evidence
  on public.pos_integrations;
create trigger pos_integrations_external_location_id_padded_identity_key_evidence
before insert or update on public.pos_integrations
for each row execute function private.enforce_pos_integration_external_location_id_padded_identity_key_evidence();

revoke all on function private.enforce_pos_integration_external_location_id_padded_identity_key_evidence()
  from public, anon, authenticated, service_role;

comment on function private.enforce_pos_integration_external_location_id_padded_identity_key_evidence() is
  'Fail closed: pos_integrations external_location_id must equal btrim when non-null.';

alter table public.pos_integrations
  drop constraint if exists pos_integrations_external_location_id_unpadded_check;
alter table public.pos_integrations
  add constraint pos_integrations_external_location_id_unpadded_check check (
    external_location_id is null
    or external_location_id = btrim(external_location_id)
  ) not valid;

comment on constraint pos_integrations_external_location_id_unpadded_check
  on public.pos_integrations is
  'external_location_id must equal btrim(external_location_id) when non-null. NOT VALID skips legacy rows.';
