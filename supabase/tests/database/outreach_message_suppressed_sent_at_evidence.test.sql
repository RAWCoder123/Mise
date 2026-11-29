create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_message_suppressed_sent_at_evidence.test.sql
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
  'e2b00000-0000-4000-8000-000000000001',
  'Outreach Suppressed Sent-At Evidence Campaign',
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
  ('e2b00000-0000-4000-8000-000000000011', 'Lead One Suppressed Sent Kitchen',
   'lead-one-suppressed-sent-at@mise.test', 'https://example.com/lead-one',
   'public_business_contact', 'new'),
  ('e2b00000-0000-4000-8000-000000000012', 'Lead Two Suppressed Sent Kitchen',
   'lead-two-suppressed-sent-at@mise.test', 'https://example.com/lead-two',
   'public_business_contact', 'new'),
  ('e2b00000-0000-4000-8000-000000000013', 'Lead Three Suppressed Sent Kitchen',
   'lead-three-suppressed-sent-at@mise.test', 'https://example.com/lead-three',
   'public_business_contact', 'new'),
  ('e2b00000-0000-4000-8000-000000000014', 'Lead Four Suppressed Sent Kitchen',
   'lead-four-suppressed-sent-at@mise.test', 'https://example.com/lead-four',
   'public_business_contact', 'new'),
  ('e2b00000-0000-4000-8000-000000000015', 'Lead Five Suppressed Sent Kitchen',
   'lead-five-suppressed-sent-at@mise.test', 'https://example.com/lead-five',
   'public_business_contact', 'new'),
  ('e2b00000-0000-4000-8000-000000000016', 'Lead Six Suppressed Sent Kitchen',
   'lead-six-suppressed-sent-at@mise.test', 'https://example.com/lead-six',
   'public_business_contact', 'new'),
  ('e2b00000-0000-4000-8000-000000000017', 'Lead Seven Suppressed Sent Kitchen',
   'lead-seven-suppressed-sent-at@mise.test', 'https://example.com/lead-seven',
   'public_business_contact', 'new'),
  ('e2b00000-0000-4000-8000-000000000018', 'Lead Eight Suppressed Sent Kitchen',
   'lead-eight-suppressed-sent-at@mise.test', 'https://example.com/lead-eight',
   'public_business_contact', 'new'),
  ('e2b00000-0000-4000-8000-000000000019', 'Lead Nine Suppressed Sent Kitchen',
   'lead-nine-suppressed-sent-at@mise.test', 'https://example.com/lead-nine',
   'public_business_contact', 'new'),
  ('e2b00000-0000-4000-8000-00000000001a', 'Lead Ten Suppressed Sent Kitchen',
   'lead-ten-suppressed-sent-at@mise.test', 'https://example.com/lead-ten',
   'public_business_contact', 'new'),
  ('e2b00000-0000-4000-8000-00000000001b', 'Lead Eleven Suppressed Sent Kitchen',
   'lead-eleven-suppressed-sent-at@mise.test', 'https://example.com/lead-eleven',
   'public_business_contact', 'new');

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values
  ('e2b00000-0000-4000-8000-000000000021',
   'e2b00000-0000-4000-8000-000000000001',
   'e2b00000-0000-4000-8000-000000000011', 'queued'),
  ('e2b00000-0000-4000-8000-000000000022',
   'e2b00000-0000-4000-8000-000000000001',
   'e2b00000-0000-4000-8000-000000000012', 'queued'),
  ('e2b00000-0000-4000-8000-000000000023',
   'e2b00000-0000-4000-8000-000000000001',
   'e2b00000-0000-4000-8000-000000000013', 'queued'),
  ('e2b00000-0000-4000-8000-000000000024',
   'e2b00000-0000-4000-8000-000000000001',
   'e2b00000-0000-4000-8000-000000000014', 'queued'),
  ('e2b00000-0000-4000-8000-000000000025',
   'e2b00000-0000-4000-8000-000000000001',
   'e2b00000-0000-4000-8000-000000000015', 'queued'),
  ('e2b00000-0000-4000-8000-000000000026',
   'e2b00000-0000-4000-8000-000000000001',
   'e2b00000-0000-4000-8000-000000000016', 'queued'),
  ('e2b00000-0000-4000-8000-000000000027',
   'e2b00000-0000-4000-8000-000000000001',
   'e2b00000-0000-4000-8000-000000000017', 'queued'),
  ('e2b00000-0000-4000-8000-000000000028',
   'e2b00000-0000-4000-8000-000000000001',
   'e2b00000-0000-4000-8000-000000000018', 'queued'),
  ('e2b00000-0000-4000-8000-000000000029',
   'e2b00000-0000-4000-8000-000000000001',
   'e2b00000-0000-4000-8000-000000000019', 'queued'),
  ('e2b00000-0000-4000-8000-00000000002a',
   'e2b00000-0000-4000-8000-000000000001',
   'e2b00000-0000-4000-8000-00000000001a', 'queued'),
  ('e2b00000-0000-4000-8000-00000000002b',
   'e2b00000-0000-4000-8000-000000000001',
   'e2b00000-0000-4000-8000-00000000001b', 'queued');

select has_function(
  'private',
  'enforce_outreach_message_suppressed_sent_at_evidence',
  'outreach message suppressed sent_at evidence guard exists'
);

-- Soft contested merge with #1341 / #1342 / #1354: stamp last_event_at,
-- non-blank last_error, and non-empty provider_message_id on fail fixtures so
-- those tips do not shadow this tip's exact error when they land alongside
-- this INSERT-only tip.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, last_error, last_event_at
    ) values (
      'e2b00000-0000-4000-8000-000000000001',
      'e2b00000-0000-4000-8000-000000000011',
      'e2b00000-0000-4000-8000-000000000021',
      0, 'suppressed',
      'Hello from Mise',
      'Body text for suppressed sent-at evidence null suppressed case.',
      '<p>Body html for suppressed sent-at evidence null suppressed case.</p>',
      'Personalized for Lead One Suppressed Sent Kitchen',
      'deterministic_fallback',
      'provider-message-suppressed-sent-at-null',
      'provider_suppression',
      now()
    )
  $sql$),
  'Outreach message send time is required for suppressed status',
  'direct outreach_messages insert cannot mint suppressed status without sent_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      sent_at, provider_message_id, last_error, last_event_at
    ) values (
      'e2b00000-0000-4000-8000-000000000001',
      'e2b00000-0000-4000-8000-000000000012',
      'e2b00000-0000-4000-8000-000000000022',
      0, 'suppressed',
      'Hello from Mise',
      'Body text for suppressed sent-at evidence stamped suppressed case.',
      '<p>Body html for suppressed sent-at evidence stamped suppressed case.</p>',
      'Personalized for Lead Two Suppressed Sent Kitchen',
      'deterministic_fallback',
      now(),
      'provider-message-suppressed-sent-at-stamped',
      'provider_suppression',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert with sent_at remains allowed for suppressed status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider
    ) values (
      'e2b00000-0000-4000-8000-000000000001',
      'e2b00000-0000-4000-8000-000000000013',
      'e2b00000-0000-4000-8000-000000000023',
      0, 'draft',
      'Hello from Mise',
      'Body text for suppressed sent-at evidence draft case.',
      '<p>Body html for suppressed sent-at evidence draft case.</p>',
      'Personalized for Lead Three Suppressed Sent Kitchen',
      'deterministic_fallback'
    )
  $sql$),
  null,
  'direct outreach_messages insert can open draft without send time'
);

-- Soft contested merge with #1350: leave bounced without sent_at under this
-- tip. Once #1350 lands, that tip's bounce/complaint guard owns the send-time
-- requirement for those statuses. Stamp last_event_at / last_error so #1341 /
-- #1342 do not shadow a leave-alone success under this tip.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      approved_at, last_error, last_event_at
    ) values (
      'e2b00000-0000-4000-8000-000000000001',
      'e2b00000-0000-4000-8000-000000000014',
      'e2b00000-0000-4000-8000-000000000024',
      0, 'bounced',
      'Hello from Mise',
      'Body text for suppressed sent-at evidence bounced leave-alone case.',
      '<p>Body html for suppressed sent-at evidence bounced leave-alone case.</p>',
      'Personalized for Lead Four Suppressed Sent Kitchen',
      'deterministic_fallback',
      now(),
      'hard_bounce',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint bounced without sent_at under this tip'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      approved_at, last_error, last_event_at
    ) values (
      'e2b00000-0000-4000-8000-000000000001',
      'e2b00000-0000-4000-8000-000000000015',
      'e2b00000-0000-4000-8000-000000000025',
      0, 'complained',
      'Hello from Mise',
      'Body text for suppressed sent-at evidence complained leave-alone case.',
      '<p>Body html for suppressed sent-at evidence complained leave-alone case.</p>',
      'Personalized for Lead Five Suppressed Sent Kitchen',
      'deterministic_fallback',
      now(),
      'spam_complaint',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint complained without sent_at under this tip'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      sent_at, provider_message_id, last_error, last_event_at
    ) values (
      'e2b00000-0000-4000-8000-000000000001',
      'e2b00000-0000-4000-8000-000000000016',
      'e2b00000-0000-4000-8000-000000000026',
      0, 'suppressed',
      'Hello from Mise',
      'Body text for suppressed sent-at evidence explicit null suppressed case.',
      '<p>Body html for suppressed sent-at evidence explicit null suppressed case.</p>',
      'Personalized for Lead Six Suppressed Sent Kitchen',
      'deterministic_fallback',
      null,
      'provider-message-suppressed-sent-at-explicit-null',
      'provider_suppression',
      now()
    )
  $sql$),
  'Outreach message send time is required for suppressed status',
  'direct outreach_messages insert cannot mint suppressed status with explicit null sent_at'
);

-- Soft contested merge with #1328 / #1337 / #1352: stamp sent_at, approved_at,
-- and provider_message_id on the sent row used for the webhook UPDATE escape.
insert into public.outreach_messages (
  campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider,
  provider_message_id, sent_at, approved_at
) values (
  'e2b00000-0000-4000-8000-000000000001',
  'e2b00000-0000-4000-8000-000000000017',
  'e2b00000-0000-4000-8000-000000000027',
  0, 'sent',
  'Hello from Mise',
  'Body text for suppressed sent-at evidence webhook update case.',
  '<p>Body html for suppressed sent-at evidence webhook update case.</p>',
  'Personalized for Lead Seven Suppressed Sent Kitchen',
  'deterministic_fallback',
  'provider-message-suppressed-sent-at-webhook-update',
  now(),
  now()
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set status = 'suppressed',
      last_error = 'provider_suppression',
      last_event_at = now(),
      updated_at = now()
    where enrollment_id = 'e2b00000-0000-4000-8000-000000000027'
      and status = 'sent'
      and sent_at is not null
  $sql$),
  null,
  'webhook suppressed UPDATE that retains sent_at remains allowed (INSERT-only tip)'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error
    ) values (
      'e2b00000-0000-4000-8000-000000000001',
      'e2b00000-0000-4000-8000-000000000018',
      'e2b00000-0000-4000-8000-000000000028',
      0, 'cancelled',
      'Hello from Mise',
      'Body text for suppressed sent-at evidence cancelled leave-alone case.',
      '<p>Body html for suppressed sent-at evidence cancelled leave-alone case.</p>',
      'Personalized for Lead Eight Suppressed Sent Kitchen',
      'deterministic_fallback',
      'recipient_unsubscribed'
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint cancelled without sent_at under this tip'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error
    ) values (
      'e2b00000-0000-4000-8000-000000000001',
      'e2b00000-0000-4000-8000-000000000019',
      'e2b00000-0000-4000-8000-000000000029',
      0, 'failed',
      'Hello from Mise',
      'Body text for suppressed sent-at evidence failed leave-alone case.',
      '<p>Body html for suppressed sent-at evidence failed leave-alone case.</p>',
      'Personalized for Lead Nine Suppressed Sent Kitchen',
      'deterministic_fallback',
      'provider_delivery_failed'
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint failed without sent_at under this tip'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error
    ) values (
      'e2b00000-0000-4000-8000-000000000001',
      'e2b00000-0000-4000-8000-00000000001a',
      'e2b00000-0000-4000-8000-00000000002a',
      0, 'send_unknown',
      'Hello from Mise',
      'Body text for suppressed sent-at evidence send_unknown leave-alone case.',
      '<p>Body html for suppressed sent-at evidence send_unknown leave-alone case.</p>',
      'Personalized for Lead Ten Suppressed Sent Kitchen',
      'deterministic_fallback',
      'provider_send_unknown'
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint send_unknown without sent_at under this tip'
);

-- INSERT-only tip: approved → suppressed UPDATE without sent_at remains
-- allowed so webhook/service UPDATEs are not blocked by this guard.
insert into public.outreach_messages (
  campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider,
  approved_at
) values (
  'e2b00000-0000-4000-8000-000000000001',
  'e2b00000-0000-4000-8000-00000000001b',
  'e2b00000-0000-4000-8000-00000000002b',
  0, 'approved',
  'Hello from Mise',
  'Body text for suppressed sent-at evidence update escape case.',
  '<p>Body html for suppressed sent-at evidence update escape case.</p>',
  'Personalized for Lead Eleven Suppressed Sent Kitchen',
  'deterministic_fallback',
  now()
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set status = 'suppressed',
      last_error = 'provider_suppression',
      last_event_at = now(),
      updated_at = now()
    where enrollment_id = 'e2b00000-0000-4000-8000-00000000002b'
      and status = 'approved'
      and sent_at is null
  $sql$),
  null,
  'suppressed UPDATE without sent_at remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
