create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_message_bounce_sent_at_evidence.test.sql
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
  'e2600000-0000-4000-8000-000000000001',
  'Outreach Bounce Sent-At Evidence Campaign',
  'Mise Ops',
  'ops@mise.test',
  'ops@mise.test',
  '100 Kitchen Lane, Austin, TX 78701',
  'Independent restaurants that need inventory ops',
  'Calm operating intelligence for independent restaurants',
  'draft'
);

insert into public.outreach_leads (
  id, business_name, email, source_url, contact_basis, status
) values
  ('e2600000-0000-4000-8000-000000000011', 'Lead One Bounce Sent Kitchen',
   'lead-one-bounce-sent-at@mise.test', 'https://example.com/lead-one',
   'public_business_contact', 'new'),
  ('e2600000-0000-4000-8000-000000000012', 'Lead Two Bounce Sent Kitchen',
   'lead-two-bounce-sent-at@mise.test', 'https://example.com/lead-two',
   'public_business_contact', 'new'),
  ('e2600000-0000-4000-8000-000000000013', 'Lead Three Bounce Sent Kitchen',
   'lead-three-bounce-sent-at@mise.test', 'https://example.com/lead-three',
   'public_business_contact', 'new'),
  ('e2600000-0000-4000-8000-000000000014', 'Lead Four Bounce Sent Kitchen',
   'lead-four-bounce-sent-at@mise.test', 'https://example.com/lead-four',
   'public_business_contact', 'new'),
  ('e2600000-0000-4000-8000-000000000015', 'Lead Five Bounce Sent Kitchen',
   'lead-five-bounce-sent-at@mise.test', 'https://example.com/lead-five',
   'public_business_contact', 'new'),
  ('e2600000-0000-4000-8000-000000000016', 'Lead Six Bounce Sent Kitchen',
   'lead-six-bounce-sent-at@mise.test', 'https://example.com/lead-six',
   'public_business_contact', 'new'),
  ('e2600000-0000-4000-8000-000000000017', 'Lead Seven Bounce Sent Kitchen',
   'lead-seven-bounce-sent-at@mise.test', 'https://example.com/lead-seven',
   'public_business_contact', 'new'),
  ('e2600000-0000-4000-8000-000000000018', 'Lead Eight Bounce Sent Kitchen',
   'lead-eight-bounce-sent-at@mise.test', 'https://example.com/lead-eight',
   'public_business_contact', 'new'),
  ('e2600000-0000-4000-8000-000000000019', 'Lead Nine Bounce Sent Kitchen',
   'lead-nine-bounce-sent-at@mise.test', 'https://example.com/lead-nine',
   'public_business_contact', 'new'),
  ('e2600000-0000-4000-8000-00000000001a', 'Lead Ten Bounce Sent Kitchen',
   'lead-ten-bounce-sent-at@mise.test', 'https://example.com/lead-ten',
   'public_business_contact', 'new'),
  ('e2600000-0000-4000-8000-00000000001b', 'Lead Eleven Bounce Sent Kitchen',
   'lead-eleven-bounce-sent-at@mise.test', 'https://example.com/lead-eleven',
   'public_business_contact', 'new');

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values
  ('e2600000-0000-4000-8000-000000000021',
   'e2600000-0000-4000-8000-000000000001',
   'e2600000-0000-4000-8000-000000000011', 'queued'),
  ('e2600000-0000-4000-8000-000000000022',
   'e2600000-0000-4000-8000-000000000001',
   'e2600000-0000-4000-8000-000000000012', 'queued'),
  ('e2600000-0000-4000-8000-000000000023',
   'e2600000-0000-4000-8000-000000000001',
   'e2600000-0000-4000-8000-000000000013', 'queued'),
  ('e2600000-0000-4000-8000-000000000024',
   'e2600000-0000-4000-8000-000000000001',
   'e2600000-0000-4000-8000-000000000014', 'queued'),
  ('e2600000-0000-4000-8000-000000000025',
   'e2600000-0000-4000-8000-000000000001',
   'e2600000-0000-4000-8000-000000000015', 'queued'),
  ('e2600000-0000-4000-8000-000000000026',
   'e2600000-0000-4000-8000-000000000001',
   'e2600000-0000-4000-8000-000000000016', 'queued'),
  ('e2600000-0000-4000-8000-000000000027',
   'e2600000-0000-4000-8000-000000000001',
   'e2600000-0000-4000-8000-000000000017', 'queued'),
  ('e2600000-0000-4000-8000-000000000028',
   'e2600000-0000-4000-8000-000000000001',
   'e2600000-0000-4000-8000-000000000018', 'queued'),
  ('e2600000-0000-4000-8000-000000000029',
   'e2600000-0000-4000-8000-000000000001',
   'e2600000-0000-4000-8000-000000000019', 'queued'),
  ('e2600000-0000-4000-8000-00000000002a',
   'e2600000-0000-4000-8000-000000000001',
   'e2600000-0000-4000-8000-00000000001a', 'queued'),
  ('e2600000-0000-4000-8000-00000000002b',
   'e2600000-0000-4000-8000-000000000001',
   'e2600000-0000-4000-8000-00000000001b', 'queued');

select has_function(
  'private',
  'enforce_outreach_message_bounce_sent_at_evidence',
  'outreach message bounce sent_at evidence guard exists'
);

-- Soft contested merge with #1341 / #1342: stamp last_event_at and non-blank
-- last_error on fail fixtures so those tips do not shadow this tip's exact
-- error when they land alongside this INSERT-only tip.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error, last_event_at
    ) values (
      'e2600000-0000-4000-8000-000000000001',
      'e2600000-0000-4000-8000-000000000011',
      'e2600000-0000-4000-8000-000000000021',
      0, 'bounced',
      'Hello from Mise',
      'Body text for bounce sent-at evidence null bounced case.',
      '<p>Body html for bounce sent-at evidence null bounced case.</p>',
      'Personalized for Lead One Bounce Sent Kitchen',
      'deterministic_fallback',
      'hard_bounce',
      now()
    )
  $sql$),
  'Outreach message send time is required for bounce or complaint status',
  'direct outreach_messages insert cannot mint bounced status without sent_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error, last_event_at
    ) values (
      'e2600000-0000-4000-8000-000000000001',
      'e2600000-0000-4000-8000-000000000012',
      'e2600000-0000-4000-8000-000000000022',
      0, 'complained',
      'Hello from Mise',
      'Body text for bounce sent-at evidence null complained case.',
      '<p>Body html for bounce sent-at evidence null complained case.</p>',
      'Personalized for Lead Two Bounce Sent Kitchen',
      'deterministic_fallback',
      'spam_complaint',
      now()
    )
  $sql$),
  'Outreach message send time is required for bounce or complaint status',
  'direct outreach_messages insert cannot mint complained status without sent_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      sent_at, last_error, last_event_at
    ) values (
      'e2600000-0000-4000-8000-000000000001',
      'e2600000-0000-4000-8000-000000000013',
      'e2600000-0000-4000-8000-000000000023',
      0, 'bounced',
      'Hello from Mise',
      'Body text for bounce sent-at evidence stamped bounced case.',
      '<p>Body html for bounce sent-at evidence stamped bounced case.</p>',
      'Personalized for Lead Three Bounce Sent Kitchen',
      'deterministic_fallback',
      now(),
      'hard_bounce',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert with sent_at remains allowed for bounced status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      sent_at, last_error, last_event_at
    ) values (
      'e2600000-0000-4000-8000-000000000001',
      'e2600000-0000-4000-8000-000000000014',
      'e2600000-0000-4000-8000-000000000024',
      0, 'complained',
      'Hello from Mise',
      'Body text for bounce sent-at evidence stamped complained case.',
      '<p>Body html for bounce sent-at evidence stamped complained case.</p>',
      'Personalized for Lead Four Bounce Sent Kitchen',
      'deterministic_fallback',
      now(),
      'spam_complaint',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert with sent_at remains allowed for complained status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider
    ) values (
      'e2600000-0000-4000-8000-000000000001',
      'e2600000-0000-4000-8000-000000000015',
      'e2600000-0000-4000-8000-000000000025',
      0, 'draft',
      'Hello from Mise',
      'Body text for bounce sent-at evidence draft case.',
      '<p>Body html for bounce sent-at evidence draft case.</p>',
      'Personalized for Lead Five Bounce Sent Kitchen',
      'deterministic_fallback'
    )
  $sql$),
  null,
  'direct outreach_messages insert can open draft without send time'
);

-- #1328 owns sent/delivered without sent_at. Stamp success under this tip with
-- sent_at so soft sibling coverage stays outside this tip's exact boundary.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      sent_at, approved_at
    ) values (
      'e2600000-0000-4000-8000-000000000001',
      'e2600000-0000-4000-8000-000000000016',
      'e2600000-0000-4000-8000-000000000026',
      0, 'sent',
      'Hello from Mise',
      'Body text for bounce sent-at evidence sent case.',
      '<p>Body html for bounce sent-at evidence sent case.</p>',
      'Personalized for Lead Six Bounce Sent Kitchen',
      'deterministic_fallback',
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint sent with sent_at under this tip'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error, last_event_at
    ) values (
      'e2600000-0000-4000-8000-000000000001',
      'e2600000-0000-4000-8000-000000000017',
      'e2600000-0000-4000-8000-000000000027',
      0, 'suppressed',
      'Hello from Mise',
      'Body text for bounce sent-at evidence suppressed leave-alone case.',
      '<p>Body html for bounce sent-at evidence suppressed leave-alone case.</p>',
      'Personalized for Lead Seven Bounce Sent Kitchen',
      'deterministic_fallback',
      'provider_suppression',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint suppressed without sent_at under this tip'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      sent_at, last_error, last_event_at
    ) values (
      'e2600000-0000-4000-8000-000000000001',
      'e2600000-0000-4000-8000-000000000018',
      'e2600000-0000-4000-8000-000000000028',
      0, 'bounced',
      'Hello from Mise',
      'Body text for bounce sent-at evidence explicit null bounced case.',
      '<p>Body html for bounce sent-at evidence explicit null bounced case.</p>',
      'Personalized for Lead Eight Bounce Sent Kitchen',
      'deterministic_fallback',
      null,
      'hard_bounce',
      now()
    )
  $sql$),
  'Outreach message send time is required for bounce or complaint status',
  'direct outreach_messages insert cannot mint bounced status with explicit null sent_at'
);

insert into public.outreach_messages (
  campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider,
  sent_at, approved_at
) values (
  'e2600000-0000-4000-8000-000000000001',
  'e2600000-0000-4000-8000-000000000019',
  'e2600000-0000-4000-8000-000000000029',
  0, 'sent',
  'Hello from Mise',
  'Body text for bounce sent-at evidence webhook update case.',
  '<p>Body html for bounce sent-at evidence webhook update case.</p>',
  'Personalized for Lead Nine Bounce Sent Kitchen',
  'deterministic_fallback',
  now(),
  now()
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set status = 'bounced',
      last_error = 'hard_bounce',
      last_event_at = now(),
      updated_at = now()
    where enrollment_id = 'e2600000-0000-4000-8000-000000000029'
      and status = 'sent'
      and sent_at is not null
  $sql$),
  null,
  'webhook bounce UPDATE that retains sent_at remains allowed (INSERT-only tip)'
);

insert into public.outreach_messages (
  campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider,
  approved_at
) values (
  'e2600000-0000-4000-8000-000000000001',
  'e2600000-0000-4000-8000-00000000001a',
  'e2600000-0000-4000-8000-00000000002a',
  0, 'approved',
  'Hello from Mise',
  'Body text for bounce sent-at evidence update escape case.',
  '<p>Body html for bounce sent-at evidence update escape case.</p>',
  'Personalized for Lead Ten Bounce Sent Kitchen',
  'deterministic_fallback',
  now()
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set status = 'complained',
      last_error = 'spam_complaint',
      last_event_at = now(),
      updated_at = now()
    where enrollment_id = 'e2600000-0000-4000-8000-00000000002a'
      and status = 'approved'
      and sent_at is null
  $sql$),
  null,
  'complaint UPDATE without sent_at remains allowed (INSERT-only tip)'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error
    ) values (
      'e2600000-0000-4000-8000-000000000001',
      'e2600000-0000-4000-8000-00000000001b',
      'e2600000-0000-4000-8000-00000000002b',
      0, 'cancelled',
      'Hello from Mise',
      'Body text for bounce sent-at evidence cancelled leave-alone case.',
      '<p>Body html for bounce sent-at evidence cancelled leave-alone case.</p>',
      'Personalized for Lead Eleven Bounce Sent Kitchen',
      'deterministic_fallback',
      'recipient_unsubscribed'
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint cancelled without sent_at under this tip'
);

select * from finish();
rollback;
