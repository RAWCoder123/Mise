create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_message_suppressed_approved_at_evidence.test.sql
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
  'e2c00000-0000-4000-8000-000000000001',
  'Outreach Suppressed Approved-At Evidence Campaign',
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
  ('e2c00000-0000-4000-8000-000000000011', 'Lead One Suppressed Approved Kitchen',
   'lead-one-suppressed-approved-at@mise.test', 'https://example.com/lead-one',
   'public_business_contact', 'new'),
  ('e2c00000-0000-4000-8000-000000000012', 'Lead Two Suppressed Approved Kitchen',
   'lead-two-suppressed-approved-at@mise.test', 'https://example.com/lead-two',
   'public_business_contact', 'new'),
  ('e2c00000-0000-4000-8000-000000000013', 'Lead Three Suppressed Approved Kitchen',
   'lead-three-suppressed-approved-at@mise.test', 'https://example.com/lead-three',
   'public_business_contact', 'new'),
  ('e2c00000-0000-4000-8000-000000000014', 'Lead Four Suppressed Approved Kitchen',
   'lead-four-suppressed-approved-at@mise.test', 'https://example.com/lead-four',
   'public_business_contact', 'new'),
  ('e2c00000-0000-4000-8000-000000000015', 'Lead Five Suppressed Approved Kitchen',
   'lead-five-suppressed-approved-at@mise.test', 'https://example.com/lead-five',
   'public_business_contact', 'new'),
  ('e2c00000-0000-4000-8000-000000000016', 'Lead Six Suppressed Approved Kitchen',
   'lead-six-suppressed-approved-at@mise.test', 'https://example.com/lead-six',
   'public_business_contact', 'new'),
  ('e2c00000-0000-4000-8000-000000000017', 'Lead Seven Suppressed Approved Kitchen',
   'lead-seven-suppressed-approved-at@mise.test', 'https://example.com/lead-seven',
   'public_business_contact', 'new'),
  ('e2c00000-0000-4000-8000-000000000018', 'Lead Eight Suppressed Approved Kitchen',
   'lead-eight-suppressed-approved-at@mise.test', 'https://example.com/lead-eight',
   'public_business_contact', 'new'),
  ('e2c00000-0000-4000-8000-000000000019', 'Lead Nine Suppressed Approved Kitchen',
   'lead-nine-suppressed-approved-at@mise.test', 'https://example.com/lead-nine',
   'public_business_contact', 'new'),
  ('e2c00000-0000-4000-8000-00000000001a', 'Lead Ten Suppressed Approved Kitchen',
   'lead-ten-suppressed-approved-at@mise.test', 'https://example.com/lead-ten',
   'public_business_contact', 'new'),
  ('e2c00000-0000-4000-8000-00000000001b', 'Lead Eleven Suppressed Approved Kitchen',
   'lead-eleven-suppressed-approved-at@mise.test', 'https://example.com/lead-eleven',
   'public_business_contact', 'new');

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values
  ('e2c00000-0000-4000-8000-000000000021',
   'e2c00000-0000-4000-8000-000000000001',
   'e2c00000-0000-4000-8000-000000000011', 'queued'),
  ('e2c00000-0000-4000-8000-000000000022',
   'e2c00000-0000-4000-8000-000000000001',
   'e2c00000-0000-4000-8000-000000000012', 'queued'),
  ('e2c00000-0000-4000-8000-000000000023',
   'e2c00000-0000-4000-8000-000000000001',
   'e2c00000-0000-4000-8000-000000000013', 'queued'),
  ('e2c00000-0000-4000-8000-000000000024',
   'e2c00000-0000-4000-8000-000000000001',
   'e2c00000-0000-4000-8000-000000000014', 'queued'),
  ('e2c00000-0000-4000-8000-000000000025',
   'e2c00000-0000-4000-8000-000000000001',
   'e2c00000-0000-4000-8000-000000000015', 'queued'),
  ('e2c00000-0000-4000-8000-000000000026',
   'e2c00000-0000-4000-8000-000000000001',
   'e2c00000-0000-4000-8000-000000000016', 'queued'),
  ('e2c00000-0000-4000-8000-000000000027',
   'e2c00000-0000-4000-8000-000000000001',
   'e2c00000-0000-4000-8000-000000000017', 'queued'),
  ('e2c00000-0000-4000-8000-000000000028',
   'e2c00000-0000-4000-8000-000000000001',
   'e2c00000-0000-4000-8000-000000000018', 'queued'),
  ('e2c00000-0000-4000-8000-000000000029',
   'e2c00000-0000-4000-8000-000000000001',
   'e2c00000-0000-4000-8000-000000000019', 'queued'),
  ('e2c00000-0000-4000-8000-00000000002a',
   'e2c00000-0000-4000-8000-000000000001',
   'e2c00000-0000-4000-8000-00000000001a', 'queued'),
  ('e2c00000-0000-4000-8000-00000000002b',
   'e2c00000-0000-4000-8000-000000000001',
   'e2c00000-0000-4000-8000-00000000001b', 'queued');

select has_function(
  'private',
  'enforce_outreach_message_suppressed_approved_at_evidence',
  'outreach message suppressed approved_at evidence guard exists'
);

-- Soft contested merge with #1355 / #1341 / ready #1666 / #1342 / #1354:
-- stamp sent_at, last_event_at, non-blank last_error, and non-empty
-- provider_message_id on fail fixtures so those tips do not shadow this tip's
-- exact error when they land alongside this INSERT-only tip.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, last_error, last_event_at
    ) values (
      'e2c00000-0000-4000-8000-000000000001',
      'e2c00000-0000-4000-8000-000000000011',
      'e2c00000-0000-4000-8000-000000000021',
      0, 'suppressed',
      'Hello from Mise',
      'Body text for suppressed approved-at evidence null suppressed case.',
      '<p>Body html for suppressed approved-at evidence null suppressed case.</p>',
      'Personalized for Lead One Suppressed Approved Kitchen',
      'deterministic_fallback',
      'provider-message-suppressed-approved-at-null',
      now(),
      'provider_suppression',
      now()
    )
  $sql$),
  'Outreach message approval time is required for suppressed status',
  'direct outreach_messages insert cannot mint suppressed status without approved_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      approved_at, provider_message_id, sent_at, last_error, last_event_at
    ) values (
      'e2c00000-0000-4000-8000-000000000001',
      'e2c00000-0000-4000-8000-000000000012',
      'e2c00000-0000-4000-8000-000000000022',
      0, 'suppressed',
      'Hello from Mise',
      'Body text for suppressed approved-at evidence stamped suppressed case.',
      '<p>Body html for suppressed approved-at evidence stamped suppressed case.</p>',
      'Personalized for Lead Two Suppressed Approved Kitchen',
      'deterministic_fallback',
      now(),
      'provider-message-suppressed-approved-at-stamped',
      now(),
      'provider_suppression',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert with approved_at remains allowed for suppressed status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider
    ) values (
      'e2c00000-0000-4000-8000-000000000001',
      'e2c00000-0000-4000-8000-000000000013',
      'e2c00000-0000-4000-8000-000000000023',
      0, 'draft',
      'Hello from Mise',
      'Body text for suppressed approved-at evidence draft case.',
      '<p>Body html for suppressed approved-at evidence draft case.</p>',
      'Personalized for Lead Three Suppressed Approved Kitchen',
      'deterministic_fallback'
    )
  $sql$),
  null,
  'direct outreach_messages insert can open draft without approval time'
);

-- Soft contested merge with #1351: leave bounced without approved_at under this
-- tip. Once #1351 lands, that tip's bounce/complaint guard owns the approval
-- time requirement for those statuses. Stamp sent_at / last_event_at /
-- last_error so #1350 / #1341 / #1342 do not shadow a leave-alone success
-- under this tip.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      sent_at, last_error, last_event_at
    ) values (
      'e2c00000-0000-4000-8000-000000000001',
      'e2c00000-0000-4000-8000-000000000014',
      'e2c00000-0000-4000-8000-000000000024',
      0, 'bounced',
      'Hello from Mise',
      'Body text for suppressed approved-at evidence bounced leave-alone case.',
      '<p>Body html for suppressed approved-at evidence bounced leave-alone case.</p>',
      'Personalized for Lead Four Suppressed Approved Kitchen',
      'deterministic_fallback',
      now(),
      'hard_bounce',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint bounced without approved_at under this tip'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      sent_at, last_error, last_event_at
    ) values (
      'e2c00000-0000-4000-8000-000000000001',
      'e2c00000-0000-4000-8000-000000000015',
      'e2c00000-0000-4000-8000-000000000025',
      0, 'complained',
      'Hello from Mise',
      'Body text for suppressed approved-at evidence complained leave-alone case.',
      '<p>Body html for suppressed approved-at evidence complained leave-alone case.</p>',
      'Personalized for Lead Five Suppressed Approved Kitchen',
      'deterministic_fallback',
      now(),
      'spam_complaint',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint complained without approved_at under this tip'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      approved_at, provider_message_id, sent_at, last_error, last_event_at
    ) values (
      'e2c00000-0000-4000-8000-000000000001',
      'e2c00000-0000-4000-8000-000000000016',
      'e2c00000-0000-4000-8000-000000000026',
      0, 'suppressed',
      'Hello from Mise',
      'Body text for suppressed approved-at evidence explicit null suppressed case.',
      '<p>Body html for suppressed approved-at evidence explicit null suppressed case.</p>',
      'Personalized for Lead Six Suppressed Approved Kitchen',
      'deterministic_fallback',
      null,
      'provider-message-suppressed-approved-at-explicit-null',
      now(),
      'provider_suppression',
      now()
    )
  $sql$),
  'Outreach message approval time is required for suppressed status',
  'direct outreach_messages insert cannot mint suppressed status with explicit null approved_at'
);

-- Soft contested merge with #1328 / #1337 / #1352 / #1355: stamp sent_at,
-- approved_at, and provider_message_id on the sent row used for the webhook
-- UPDATE escape.
insert into public.outreach_messages (
  campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider,
  provider_message_id, sent_at, approved_at
) values (
  'e2c00000-0000-4000-8000-000000000001',
  'e2c00000-0000-4000-8000-000000000017',
  'e2c00000-0000-4000-8000-000000000027',
  0, 'sent',
  'Hello from Mise',
  'Body text for suppressed approved-at evidence webhook update case.',
  '<p>Body html for suppressed approved-at evidence webhook update case.</p>',
  'Personalized for Lead Seven Suppressed Approved Kitchen',
  'deterministic_fallback',
  'provider-message-suppressed-approved-at-webhook-update',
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
    where enrollment_id = 'e2c00000-0000-4000-8000-000000000027'
      and status = 'sent'
      and approved_at is not null
  $sql$),
  null,
  'webhook suppressed UPDATE that retains approved_at remains allowed (INSERT-only tip)'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error
    ) values (
      'e2c00000-0000-4000-8000-000000000001',
      'e2c00000-0000-4000-8000-000000000018',
      'e2c00000-0000-4000-8000-000000000028',
      0, 'cancelled',
      'Hello from Mise',
      'Body text for suppressed approved-at evidence cancelled leave-alone case.',
      '<p>Body html for suppressed approved-at evidence cancelled leave-alone case.</p>',
      'Personalized for Lead Eight Suppressed Approved Kitchen',
      'deterministic_fallback',
      'recipient_unsubscribed'
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint cancelled without approved_at under this tip'
);

-- Soft contested merge with #1326 / ready #1661 / #1341 / ready #1666: stamp
-- last_error and last_event_at on failed leave-alone so those tips do not
-- shadow a leave-alone success under this tip.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error, last_event_at
    ) values (
      'e2c00000-0000-4000-8000-000000000001',
      'e2c00000-0000-4000-8000-000000000019',
      'e2c00000-0000-4000-8000-000000000029',
      0, 'failed',
      'Hello from Mise',
      'Body text for suppressed approved-at evidence failed leave-alone case.',
      '<p>Body html for suppressed approved-at evidence failed leave-alone case.</p>',
      'Personalized for Lead Nine Suppressed Approved Kitchen',
      'deterministic_fallback',
      'provider_delivery_failed',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint failed without approved_at under this tip'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error
    ) values (
      'e2c00000-0000-4000-8000-000000000001',
      'e2c00000-0000-4000-8000-00000000001a',
      'e2c00000-0000-4000-8000-00000000002a',
      0, 'send_unknown',
      'Hello from Mise',
      'Body text for suppressed approved-at evidence send_unknown leave-alone case.',
      '<p>Body html for suppressed approved-at evidence send_unknown leave-alone case.</p>',
      'Personalized for Lead Ten Suppressed Approved Kitchen',
      'deterministic_fallback',
      'provider_send_unknown'
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint send_unknown without approved_at under this tip'
);

-- INSERT-only tip: approved → suppressed UPDATE remains allowed so
-- webhook/service UPDATEs are not blocked by this guard.
insert into public.outreach_messages (
  campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider,
  approved_at
) values (
  'e2c00000-0000-4000-8000-000000000001',
  'e2c00000-0000-4000-8000-00000000001b',
  'e2c00000-0000-4000-8000-00000000002b',
  0, 'approved',
  'Hello from Mise',
  'Body text for suppressed approved-at evidence update escape case.',
  '<p>Body html for suppressed approved-at evidence update escape case.</p>',
  'Personalized for Lead Eleven Suppressed Approved Kitchen',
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
    where enrollment_id = 'e2c00000-0000-4000-8000-00000000002b'
      and status = 'approved'
      and approved_at is not null
  $sql$),
  null,
  'suppressed UPDATE that retains approved_at remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
