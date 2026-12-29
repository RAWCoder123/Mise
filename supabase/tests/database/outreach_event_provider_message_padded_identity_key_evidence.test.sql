create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_event_provider_message_padded_identity_key_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(11);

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
  'a1b00000-0000-4000-8000-000000000104',
  'msg_update_base_provider_event_04',
  null,
  null,
  'email.delivered',
  '2026-12-01T13:00:00Z'
);

select has_function(
  'private',
  'enforce_outreach_event_provider_message_padded_identity_key_evidence',
  'padded outreach event provider_message_id identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_events (
      id, provider_event_id, provider_message_id, message_id, event_type, occurred_at
    ) values (
      'a1b00000-0000-4000-8000-000000000101',
      'msg_padded_provider_event_1',
      '  re_padded_provider_message_1  ',
      null,
      'email.delivered',
      '2026-12-01T13:01:00Z'
    )
  $sql$),
  'Outreach event provider message id must be unpadded',
  'direct insert rejects padded provider_message_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_events (
      id, provider_event_id, provider_message_id, message_id, event_type, occurred_at
    ) values (
      'a1b00000-0000-4000-8000-000000000102',
      'msg_padded_provider_event_2',
      E'\tre_padded_provider_message_2\n',
      null,
      'email.delivered',
      '2026-12-01T13:02:00Z'
    )
  $sql$),
  'Outreach event provider message id must be unpadded',
  'direct insert rejects tab/newline-padded provider_message_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_events (
      id, provider_event_id, provider_message_id, message_id, event_type, occurred_at
    ) values (
      'a1b00000-0000-4000-8000-000000000103',
      'msg_trimmed_provider_event_3',
      're_trimmed_provider_message_3',
      null,
      'email.delivered',
      '2026-12-01T13:03:00Z'
    )
  $sql$),
  null,
  'direct insert accepts trimmed provider_message_id'
);

select is(
  (select provider_message_id from public.outreach_events
    where id = 'a1b00000-0000-4000-8000-000000000103'),
  're_trimmed_provider_message_3',
  'trimmed provider_message_id is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_events (
      id, provider_event_id, provider_message_id, message_id, event_type, occurred_at
    ) values (
      'a1b00000-0000-4000-8000-000000000105',
      'msg_null_provider_event_5',
      null,
      null,
      'email.delivered',
      '2026-12-01T13:05:00Z'
    )
  $sql$),
  null,
  'direct insert accepts null provider_message_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_events (
      id, provider_event_id, provider_message_id, message_id, event_type, occurred_at
    ) values (
      'a1b00000-0000-4000-8000-000000000106',
      'msg_padded_twin_provider_event_6',
      '  re_trimmed_provider_message_3  ',
      null,
      'email.delivered',
      '2026-12-01T13:06:00Z'
    )
  $sql$),
  'Outreach event provider message id must be unpadded',
  'padded twin of an existing trimmed provider_message_id is rejected by shape'
);

select is(
  (select count(*)::integer from public.outreach_events
    where provider_message_id is not null
      and btrim(provider_message_id) = 're_trimmed_provider_message_3'),
  1,
  'only the trimmed provider_message_id exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_events (
      id, provider_event_id, provider_message_id, message_id, event_type, occurred_at
    ) values (
      'a1b00000-0000-4000-8000-000000000107',
      'msg_whitespace_provider_event_7',
      '   ',
      null,
      'email.delivered',
      '2026-12-01T13:07:00Z'
    )
  $sql$),
  'Outreach event provider message id must be unpadded',
  'direct insert rejects whitespace-only provider_message_id'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_events
    set provider_message_id = '  re_update_padded_provider_message  '
    where id = 'a1b00000-0000-4000-8000-000000000104'
  $sql$),
  'Outreach event provider message id must be unpadded',
  'direct update rejects padded provider_message_id'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_events
    set provider_message_id = 're_update_trimmed_provider_message_4'
    where id = 'a1b00000-0000-4000-8000-000000000104'
  $sql$),
  null,
  'direct update accepts trimmed provider_message_id'
);

select * from finish();
rollback;
