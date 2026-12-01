create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_event_provider_event_padded_identity_key_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(10);

create or replace function pg_temp.error_of(statement text)
returns text language plpgsql as $$
begin execute statement; return null;
exception when others then return sqlerrm;
end;
$$;

-- Seed a clean event used only by the UPDATE assertions below.
insert into public.outreach_events (
  id, provider_event_id, provider_message_id, message_id, event_type, occurred_at
) values (
  'a1a00000-0000-4000-8000-000000000104',
  'msg_update_base_provider_event_04',
  null,
  null,
  'email.delivered',
  '2026-12-01T12:00:00Z'
);

select has_function(
  'private',
  'enforce_outreach_event_provider_event_padded_identity_key_evidence',
  'padded outreach event provider_event_id identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_events (
      id, provider_event_id, provider_message_id, message_id, event_type, occurred_at
    ) values (
      'a1a00000-0000-4000-8000-000000000101',
      '  msg_padded_provider_event_1  ',
      null,
      null,
      'email.delivered',
      '2026-12-01T12:01:00Z'
    )
  $sql$),
  'Outreach event provider event id must be unpadded',
  'direct insert rejects padded provider_event_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_events (
      id, provider_event_id, provider_message_id, message_id, event_type, occurred_at
    ) values (
      'a1a00000-0000-4000-8000-000000000102',
      E'\tmsg_padded_provider_event_2\n',
      null,
      null,
      'email.delivered',
      '2026-12-01T12:02:00Z'
    )
  $sql$),
  'Outreach event provider event id must be unpadded',
  'direct insert rejects tab/newline-padded provider_event_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_events (
      id, provider_event_id, provider_message_id, message_id, event_type, occurred_at
    ) values (
      'a1a00000-0000-4000-8000-000000000103',
      'msg_trimmed_provider_event_3',
      null,
      null,
      'email.delivered',
      '2026-12-01T12:03:00Z'
    )
  $sql$),
  null,
  'direct insert accepts trimmed provider_event_id'
);

select is(
  (select provider_event_id from public.outreach_events
    where id = 'a1a00000-0000-4000-8000-000000000103'),
  'msg_trimmed_provider_event_3',
  'trimmed provider_event_id is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_events (
      id, provider_event_id, provider_message_id, message_id, event_type, occurred_at
    ) values (
      'a1a00000-0000-4000-8000-000000000106',
      '  msg_trimmed_provider_event_3  ',
      null,
      null,
      'email.delivered',
      '2026-12-01T12:06:00Z'
    )
  $sql$),
  'Outreach event provider event id must be unpadded',
  'padded twin of an existing trimmed provider_event_id is rejected by shape'
);

select is(
  (select count(*)::integer from public.outreach_events
    where btrim(provider_event_id) = 'msg_trimmed_provider_event_3'),
  1,
  'only the trimmed provider_event_id exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_events (
      id, provider_event_id, provider_message_id, message_id, event_type, occurred_at
    ) values (
      'a1a00000-0000-4000-8000-000000000107',
      '   ',
      null,
      null,
      'email.delivered',
      '2026-12-01T12:07:00Z'
    )
  $sql$),
  'Outreach event provider event id must be unpadded',
  'direct insert rejects whitespace-only provider_event_id'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_events
    set provider_event_id = '  msg_update_padded_provider_event  '
    where id = 'a1a00000-0000-4000-8000-000000000104'
  $sql$),
  'Outreach event provider event id must be unpadded',
  'direct update rejects padded provider_event_id'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_events
    set provider_event_id = 'msg_update_trimmed_provider_event_4'
    where id = 'a1a00000-0000-4000-8000-000000000104'
  $sql$),
  null,
  'direct update accepts trimmed provider_event_id'
);

select * from finish();
rollback;
