create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_message_last_event_at_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(12);

create or replace function pg_temp.error_of(statement text)
returns text language plpgsql as $$
begin execute statement; return null;
exception when others then return sqlerrm;
end;
$$;

insert into public.outreach_campaigns (
  id, name, sender_name, sender_email, reply_to, company_postal_address,
  audience_description, value_proposition, status
) values (
  'e2400000-0000-4000-8000-000000000001',
  'Outreach Last-Event-At Evidence Campaign',
  'Mise Ops',
  'ops-last-event-at@mise.test',
  'ops-last-event-at@mise.test',
  '100 Kitchen Lane, Austin, TX 78701',
  'Independent restaurants that need inventory ops',
  'Calm operating intelligence for independent restaurants',
  'draft'
);

insert into public.outreach_leads (
  id, business_name, email, source_url, contact_basis, status
) values
  ('e2400000-0000-4000-8000-000000000011', 'Lead One Last Event Kitchen',
   'lead-one-last-event-at-evidence@mise.test', 'https://example.com/lead-one-last-event-at',
   'public_business_contact', 'new'),
  ('e2400000-0000-4000-8000-000000000012', 'Lead Two Last Event Kitchen',
   'lead-two-last-event-at-evidence@mise.test', 'https://example.com/lead-two-last-event-at',
   'public_business_contact', 'new'),
  ('e2400000-0000-4000-8000-000000000013', 'Lead Three Last Event Kitchen',
   'lead-three-last-event-at-evidence@mise.test', 'https://example.com/lead-three-last-event-at',
   'public_business_contact', 'new'),
  ('e2400000-0000-4000-8000-000000000014', 'Lead Four Last Event Kitchen',
   'lead-four-last-event-at-evidence@mise.test', 'https://example.com/lead-four-last-event-at',
   'public_business_contact', 'new'),
  ('e2400000-0000-4000-8000-000000000015', 'Lead Five Last Event Kitchen',
   'lead-five-last-event-at-evidence@mise.test', 'https://example.com/lead-five-last-event-at',
   'public_business_contact', 'new'),
  ('e2400000-0000-4000-8000-000000000016', 'Lead Six Last Event Kitchen',
   'lead-six-last-event-at-evidence@mise.test', 'https://example.com/lead-six-last-event-at',
   'public_business_contact', 'new'),
  ('e2400000-0000-4000-8000-000000000017', 'Lead Seven Last Event Kitchen',
   'lead-seven-last-event-at-evidence@mise.test', 'https://example.com/lead-seven-last-event-at',
   'public_business_contact', 'new'),
  ('e2400000-0000-4000-8000-000000000018', 'Lead Eight Last Event Kitchen',
   'lead-eight-last-event-at-evidence@mise.test', 'https://example.com/lead-eight-last-event-at',
   'public_business_contact', 'new'),
  ('e2400000-0000-4000-8000-000000000019', 'Lead Nine Last Event Kitchen',
   'lead-nine-last-event-at-evidence@mise.test', 'https://example.com/lead-nine-last-event-at',
   'public_business_contact', 'new'),
  ('e2400000-0000-4000-8000-00000000001a', 'Lead Ten Last Event Kitchen',
   'lead-ten-last-event-at-evidence@mise.test', 'https://example.com/lead-ten-last-event-at',
   'public_business_contact', 'new'),
  ('e2400000-0000-4000-8000-00000000001b', 'Lead Eleven Last Event Kitchen',
   'lead-eleven-last-event-at-evidence@mise.test', 'https://example.com/lead-eleven-last-event-at',
   'public_business_contact', 'new');

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values
  ('e2400000-0000-4000-8000-000000000021',
   'e2400000-0000-4000-8000-000000000001',
   'e2400000-0000-4000-8000-000000000011', 'queued'),
  ('e2400000-0000-4000-8000-000000000022',
   'e2400000-0000-4000-8000-000000000001',
   'e2400000-0000-4000-8000-000000000012', 'queued'),
  ('e2400000-0000-4000-8000-000000000023',
   'e2400000-0000-4000-8000-000000000001',
   'e2400000-0000-4000-8000-000000000013', 'queued'),
  ('e2400000-0000-4000-8000-000000000024',
   'e2400000-0000-4000-8000-000000000001',
   'e2400000-0000-4000-8000-000000000014', 'queued'),
  ('e2400000-0000-4000-8000-000000000025',
   'e2400000-0000-4000-8000-000000000001',
   'e2400000-0000-4000-8000-000000000015', 'queued'),
  ('e2400000-0000-4000-8000-000000000026',
   'e2400000-0000-4000-8000-000000000001',
   'e2400000-0000-4000-8000-000000000016', 'queued'),
  ('e2400000-0000-4000-8000-000000000027',
   'e2400000-0000-4000-8000-000000000001',
   'e2400000-0000-4000-8000-000000000017', 'queued'),
  ('e2400000-0000-4000-8000-000000000028',
   'e2400000-0000-4000-8000-000000000001',
   'e2400000-0000-4000-8000-000000000018', 'queued'),
  ('e2400000-0000-4000-8000-000000000029',
   'e2400000-0000-4000-8000-000000000001',
   'e2400000-0000-4000-8000-000000000019', 'queued'),
  ('e2400000-0000-4000-8000-00000000002a',
   'e2400000-0000-4000-8000-000000000001',
   'e2400000-0000-4000-8000-00000000001a', 'queued'),
  ('e2400000-0000-4000-8000-00000000002b',
   'e2400000-0000-4000-8000-000000000001',
   'e2400000-0000-4000-8000-00000000001b', 'queued');

select has_function(
  'private',
  'enforce_outreach_message_last_event_at_evidence',
  'outreach message last_event_at evidence guard exists'
);

-- Soft contested merge with tip #1775 and alone-OK #1663 / #1665: stamp
-- provider_message_id / sent_at / approved_at so coexistence still rejects on
-- the last_event_at tip (this tip's failure mode), not siblings.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at
    ) values (
      'e2400000-0000-4000-8000-000000000001',
      'e2400000-0000-4000-8000-000000000011',
      'e2400000-0000-4000-8000-000000000021',
      0, 'delivered',
      'Hello from Mise',
      'Body text for last_event_at evidence null delivered case.',
      '<p>Body html for last_event_at evidence null delivered case.</p>',
      'Personalized for Lead One Last Event Kitchen',
      'deterministic_fallback',
      'provider-message-last-event-at-null-delivered',
      now(),
      now()
    )
  $sql$),
  'Outreach message provider event time is required',
  'direct outreach_messages insert cannot mint delivered status without last_event_at'
);

-- Soft contested merge with tip #1773 / #1774 / #1807: stamp
-- provider_message_id / sent_at / last_error so those tips do not shadow the
-- exact last_event_at error.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, last_error
    ) values (
      'e2400000-0000-4000-8000-000000000001',
      'e2400000-0000-4000-8000-000000000012',
      'e2400000-0000-4000-8000-000000000022',
      0, 'bounced',
      'Hello from Mise',
      'Body text for last_event_at evidence null bounced case.',
      '<p>Body html for last_event_at evidence null bounced case.</p>',
      'Personalized for Lead Two Last Event Kitchen',
      'deterministic_fallback',
      'provider-message-last-event-at-null-bounced',
      now(),
      'hard_bounce'
    )
  $sql$),
  'Outreach message provider event time is required',
  'direct outreach_messages insert cannot mint bounced status without last_event_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, last_error
    ) values (
      'e2400000-0000-4000-8000-000000000001',
      'e2400000-0000-4000-8000-000000000013',
      'e2400000-0000-4000-8000-000000000023',
      0, 'complained',
      'Hello from Mise',
      'Body text for last_event_at evidence null complained case.',
      '<p>Body html for last_event_at evidence null complained case.</p>',
      'Personalized for Lead Three Last Event Kitchen',
      'deterministic_fallback',
      'provider-message-last-event-at-null-complained',
      now(),
      'spam_complaint'
    )
  $sql$),
  'Outreach message provider event time is required',
  'direct outreach_messages insert cannot mint complained status without last_event_at'
);

-- Soft contested merge with tip #1806 / ready #1661: stamp last_error.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error
    ) values (
      'e2400000-0000-4000-8000-000000000001',
      'e2400000-0000-4000-8000-000000000014',
      'e2400000-0000-4000-8000-000000000024',
      0, 'failed',
      'Hello from Mise',
      'Body text for last_event_at evidence null failed case.',
      '<p>Body html for last_event_at evidence null failed case.</p>',
      'Personalized for Lead Four Last Event Kitchen',
      'deterministic_fallback',
      'provider_delivery_failed'
    )
  $sql$),
  'Outreach message provider event time is required',
  'direct outreach_messages insert cannot mint failed status without last_event_at'
);

-- Soft contested merge with tip #1776 / #1777 / #1807: stamp
-- provider_message_id / approved_at / last_error so those tips do not shadow
-- the exact last_event_at error.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, approved_at, last_error
    ) values (
      'e2400000-0000-4000-8000-000000000001',
      'e2400000-0000-4000-8000-000000000015',
      'e2400000-0000-4000-8000-000000000025',
      0, 'suppressed',
      'Hello from Mise',
      'Body text for last_event_at evidence null suppressed case.',
      '<p>Body html for last_event_at evidence null suppressed case.</p>',
      'Personalized for Lead Five Last Event Kitchen',
      'deterministic_fallback',
      'provider-message-last-event-at-null-suppressed',
      now(),
      'provider_suppression'
    )
  $sql$),
  'Outreach message provider event time is required',
  'direct outreach_messages insert cannot mint suppressed status without last_event_at'
);

-- Soft contested merge with tip #1775 and alone-OK #1663 / #1665: stamp
-- provider_message_id / sent_at / approved_at on delivered success.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at, last_event_at
    ) values (
      'e2400000-0000-4000-8000-000000000001',
      'e2400000-0000-4000-8000-000000000016',
      'e2400000-0000-4000-8000-000000000026',
      0, 'delivered',
      'Hello from Mise',
      'Body text for last_event_at evidence stamped delivered case.',
      '<p>Body html for last_event_at evidence stamped delivered case.</p>',
      'Personalized for Lead Six Last Event Kitchen',
      'deterministic_fallback',
      'provider-message-last-event-at-evidence-delivered',
      now(),
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert with last_event_at remains allowed for delivered status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider
    ) values (
      'e2400000-0000-4000-8000-000000000001',
      'e2400000-0000-4000-8000-000000000017',
      'e2400000-0000-4000-8000-000000000027',
      0, 'draft',
      'Hello from Mise',
      'Body text for last_event_at evidence draft case.',
      '<p>Body html for last_event_at evidence draft case.</p>',
      'Personalized for Lead Seven Last Event Kitchen',
      'deterministic_fallback'
    )
  $sql$),
  null,
  'direct outreach_messages insert can open draft without provider event time'
);

-- Soft contested merge with tip #1775 and alone-OK #1663 / #1665; this tip
-- leaves sent alone (no last_event_at requirement).
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at
    ) values (
      'e2400000-0000-4000-8000-000000000001',
      'e2400000-0000-4000-8000-000000000018',
      'e2400000-0000-4000-8000-000000000028',
      0, 'sent',
      'Hello from Mise',
      'Body text for last_event_at evidence sent without event time.',
      '<p>Body html for last_event_at evidence sent without event time.</p>',
      'Personalized for Lead Eight Last Event Kitchen',
      'deterministic_fallback',
      'provider-message-last-event-at-evidence-sent',
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint sent status without provider event time'
);

-- Soft contested merge with tip #1775 and alone-OK #1663 / #1665 on UPDATE
-- base rows.
insert into public.outreach_messages (
  id, campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider,
  provider_message_id, sent_at, approved_at
) values (
  'e2400000-0000-4000-8000-000000000031',
  'e2400000-0000-4000-8000-000000000001',
  'e2400000-0000-4000-8000-000000000019',
  'e2400000-0000-4000-8000-000000000029',
  0, 'sent',
  'Hello from Mise',
  'Body text for last_event_at evidence update escape with time.',
  '<p>Body html for last_event_at evidence update escape with time.</p>',
  'Personalized for Lead Nine Last Event Kitchen',
  'deterministic_fallback',
  'provider-message-last-event-at-update-base',
  now(),
  now()
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set status = 'delivered',
      last_event_at = now(),
      updated_at = now()
    where id = 'e2400000-0000-4000-8000-000000000031'
      and status = 'sent'
  $sql$),
  null,
  'webhook UPDATE with last_event_at remains allowed (INSERT-only tip)'
);

insert into public.outreach_messages (
  id, campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider,
  provider_message_id, sent_at, approved_at
) values (
  'e2400000-0000-4000-8000-000000000032',
  'e2400000-0000-4000-8000-000000000001',
  'e2400000-0000-4000-8000-00000000001a',
  'e2400000-0000-4000-8000-00000000002a',
  0, 'sent',
  'Hello from Mise',
  'Body text for last_event_at evidence update escape without time.',
  '<p>Body html for last_event_at evidence update escape without time.</p>',
  'Personalized for Lead Ten Last Event Kitchen',
  'deterministic_fallback',
  'provider-message-last-event-at-update-null',
  now(),
  now()
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set status = 'delivered',
      updated_at = now()
    where id = 'e2400000-0000-4000-8000-000000000032'
      and status = 'sent'
      and last_event_at is null
  $sql$),
  null,
  'webhook UPDATE without last_event_at remains allowed (INSERT-only tip)'
);

-- Soft contested merge with tip #1773 / #1774 / #1807: stamp
-- provider_message_id / sent_at / last_error on bounced success.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, last_error, last_event_at
    ) values (
      'e2400000-0000-4000-8000-000000000001',
      'e2400000-0000-4000-8000-00000000001b',
      'e2400000-0000-4000-8000-00000000002b',
      0, 'bounced',
      'Hello from Mise',
      'Body text for last_event_at evidence stamped bounced case.',
      '<p>Body html for last_event_at evidence stamped bounced case.</p>',
      'Personalized for Lead Eleven Last Event Kitchen',
      'deterministic_fallback',
      'provider-message-last-event-at-evidence-bounced',
      now(),
      'hard_bounce',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert with last_event_at remains allowed for bounced status'
);

select * from finish();
rollback;
