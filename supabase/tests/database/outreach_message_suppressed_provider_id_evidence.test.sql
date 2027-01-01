create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_message_suppressed_provider_id_evidence.test.sql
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
  'e2a00000-0000-4000-8000-000000000001',
  'Outreach Suppressed Provider-Id Evidence Campaign',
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
  ('e2a00000-0000-4000-8000-000000000011', 'Lead One Suppressed Provider Id Kitchen',
   'lead-one-suppressed-provider-id@mise.test', 'https://example.com/lead-one',
   'public_business_contact', 'new'),
  ('e2a00000-0000-4000-8000-000000000012', 'Lead Two Suppressed Provider Id Kitchen',
   'lead-two-suppressed-provider-id@mise.test', 'https://example.com/lead-two',
   'public_business_contact', 'new'),
  ('e2a00000-0000-4000-8000-000000000013', 'Lead Three Suppressed Provider Id Kitchen',
   'lead-three-suppressed-provider-id@mise.test', 'https://example.com/lead-three',
   'public_business_contact', 'new'),
  ('e2a00000-0000-4000-8000-000000000014', 'Lead Four Suppressed Provider Id Kitchen',
   'lead-four-suppressed-provider-id@mise.test', 'https://example.com/lead-four',
   'public_business_contact', 'new'),
  ('e2a00000-0000-4000-8000-000000000015', 'Lead Five Suppressed Provider Id Kitchen',
   'lead-five-suppressed-provider-id@mise.test', 'https://example.com/lead-five',
   'public_business_contact', 'new'),
  ('e2a00000-0000-4000-8000-000000000016', 'Lead Six Suppressed Provider Id Kitchen',
   'lead-six-suppressed-provider-id@mise.test', 'https://example.com/lead-six',
   'public_business_contact', 'new'),
  ('e2a00000-0000-4000-8000-000000000017', 'Lead Seven Suppressed Provider Id Kitchen',
   'lead-seven-suppressed-provider-id@mise.test', 'https://example.com/lead-seven',
   'public_business_contact', 'new'),
  ('e2a00000-0000-4000-8000-000000000018', 'Lead Eight Suppressed Provider Id Kitchen',
   'lead-eight-suppressed-provider-id@mise.test', 'https://example.com/lead-eight',
   'public_business_contact', 'new'),
  ('e2a00000-0000-4000-8000-000000000019', 'Lead Nine Suppressed Provider Id Kitchen',
   'lead-nine-suppressed-provider-id@mise.test', 'https://example.com/lead-nine',
   'public_business_contact', 'new'),
  ('e2a00000-0000-4000-8000-00000000001a', 'Lead Ten Suppressed Provider Id Kitchen',
   'lead-ten-suppressed-provider-id@mise.test', 'https://example.com/lead-ten',
   'public_business_contact', 'new'),
  ('e2a00000-0000-4000-8000-00000000001b', 'Lead Eleven Suppressed Provider Id Kitchen',
   'lead-eleven-suppressed-provider-id@mise.test', 'https://example.com/lead-eleven',
   'public_business_contact', 'new');

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values
  ('e2a00000-0000-4000-8000-000000000021',
   'e2a00000-0000-4000-8000-000000000001',
   'e2a00000-0000-4000-8000-000000000011', 'queued'),
  ('e2a00000-0000-4000-8000-000000000022',
   'e2a00000-0000-4000-8000-000000000001',
   'e2a00000-0000-4000-8000-000000000012', 'queued'),
  ('e2a00000-0000-4000-8000-000000000023',
   'e2a00000-0000-4000-8000-000000000001',
   'e2a00000-0000-4000-8000-000000000013', 'queued'),
  ('e2a00000-0000-4000-8000-000000000024',
   'e2a00000-0000-4000-8000-000000000001',
   'e2a00000-0000-4000-8000-000000000014', 'queued'),
  ('e2a00000-0000-4000-8000-000000000025',
   'e2a00000-0000-4000-8000-000000000001',
   'e2a00000-0000-4000-8000-000000000015', 'queued'),
  ('e2a00000-0000-4000-8000-000000000026',
   'e2a00000-0000-4000-8000-000000000001',
   'e2a00000-0000-4000-8000-000000000016', 'queued'),
  ('e2a00000-0000-4000-8000-000000000027',
   'e2a00000-0000-4000-8000-000000000001',
   'e2a00000-0000-4000-8000-000000000017', 'queued'),
  ('e2a00000-0000-4000-8000-000000000028',
   'e2a00000-0000-4000-8000-000000000001',
   'e2a00000-0000-4000-8000-000000000018', 'queued'),
  ('e2a00000-0000-4000-8000-000000000029',
   'e2a00000-0000-4000-8000-000000000001',
   'e2a00000-0000-4000-8000-000000000019', 'queued'),
  ('e2a00000-0000-4000-8000-00000000002a',
   'e2a00000-0000-4000-8000-000000000001',
   'e2a00000-0000-4000-8000-00000000001a', 'queued'),
  ('e2a00000-0000-4000-8000-00000000002b',
   'e2a00000-0000-4000-8000-000000000001',
   'e2a00000-0000-4000-8000-00000000001b', 'queued');

select has_function(
  'private',
  'enforce_outreach_message_suppressed_provider_id_evidence',
  'outreach message suppressed provider_message_id evidence guard exists'
);

-- Soft contested merge with #1355 / #1680 / #1341 / ready #1666 / #1342:
-- stamp sent_at, approved_at, last_event_at, and non-blank last_error on fail
-- fixtures so those tips do not shadow this tip's exact error when they land
-- alongside this INSERT-only tip.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      sent_at, approved_at, last_error, last_event_at
    ) values (
      'e2a00000-0000-4000-8000-000000000001',
      'e2a00000-0000-4000-8000-000000000011',
      'e2a00000-0000-4000-8000-000000000021',
      0, 'suppressed',
      'Hello from Mise',
      'Body text for suppressed provider-id evidence null suppressed case.',
      '<p>Body html for suppressed provider-id evidence null suppressed case.</p>',
      'Personalized for Lead One Suppressed Provider Id Kitchen',
      'deterministic_fallback',
      now(),
      now(),
      'provider_suppression',
      now()
    )
  $sql$),
  'Outreach message provider message id is required for suppressed status',
  'direct outreach_messages insert cannot mint suppressed status without provider_message_id'
);

-- Soft-seq leave-alone for outreach_messages.provider_message_id padded tip:
-- whitespace-only ('   ') would be rejected by the padded shape guard because
-- alphabetical BEFORE trigger order fires provider_message_padded before
-- suppressed_provider_id. Empty string still fails blank-after-trim under this
-- tip's exact required error.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at, last_error, last_event_at
    ) values (
      'e2a00000-0000-4000-8000-000000000001',
      'e2a00000-0000-4000-8000-000000000012',
      'e2a00000-0000-4000-8000-000000000022',
      0, 'suppressed',
      'Hello from Mise',
      'Body text for suppressed provider-id evidence blank suppressed case.',
      '<p>Body html for suppressed provider-id evidence blank suppressed case.</p>',
      'Personalized for Lead Two Suppressed Provider Id Kitchen',
      'deterministic_fallback',
      '',
      now(),
      now(),
      'provider_suppression',
      now()
    )
  $sql$),
  'Outreach message provider message id is required for suppressed status',
  'direct outreach_messages insert cannot mint suppressed status with blank provider_message_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at, last_error, last_event_at
    ) values (
      'e2a00000-0000-4000-8000-000000000001',
      'e2a00000-0000-4000-8000-000000000013',
      'e2a00000-0000-4000-8000-000000000023',
      0, 'suppressed',
      'Hello from Mise',
      'Body text for suppressed provider-id evidence stamped suppressed case.',
      '<p>Body html for suppressed provider-id evidence stamped suppressed case.</p>',
      'Personalized for Lead Three Suppressed Provider Id Kitchen',
      'deterministic_fallback',
      'provider-message-suppressed-provider-id-evidence-suppressed',
      now(),
      now(),
      'provider_suppression',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert with provider_message_id remains allowed for suppressed status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider
    ) values (
      'e2a00000-0000-4000-8000-000000000001',
      'e2a00000-0000-4000-8000-000000000014',
      'e2a00000-0000-4000-8000-000000000024',
      0, 'draft',
      'Hello from Mise',
      'Body text for suppressed provider-id evidence draft case.',
      '<p>Body html for suppressed provider-id evidence draft case.</p>',
      'Personalized for Lead Four Suppressed Provider Id Kitchen',
      'deterministic_fallback'
    )
  $sql$),
  null,
  'direct outreach_messages insert can open draft without provider_message_id'
);

-- Soft contested merge with #1353: leave bounced without provider_message_id
-- under this tip. Once #1353 lands, that tip's bounce/complaint guard owns
-- the provider-id requirement for those statuses. Stamp sent_at / approved_at
-- / last_error / last_event_at so #1350 / #1351 / #1341 / #1342 do not shadow
-- a leave-alone success under this tip.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      sent_at, approved_at, last_error, last_event_at
    ) values (
      'e2a00000-0000-4000-8000-000000000001',
      'e2a00000-0000-4000-8000-000000000015',
      'e2a00000-0000-4000-8000-000000000025',
      0, 'bounced',
      'Hello from Mise',
      'Body text for suppressed provider-id evidence bounced leave-alone case.',
      '<p>Body html for suppressed provider-id evidence bounced leave-alone case.</p>',
      'Personalized for Lead Five Suppressed Provider Id Kitchen',
      'deterministic_fallback',
      now(),
      now(),
      'hard_bounce',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint bounced without provider_message_id under this tip'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      sent_at, approved_at, last_error, last_event_at
    ) values (
      'e2a00000-0000-4000-8000-000000000001',
      'e2a00000-0000-4000-8000-000000000016',
      'e2a00000-0000-4000-8000-000000000026',
      0, 'complained',
      'Hello from Mise',
      'Body text for suppressed provider-id evidence complained leave-alone case.',
      '<p>Body html for suppressed provider-id evidence complained leave-alone case.</p>',
      'Personalized for Lead Six Suppressed Provider Id Kitchen',
      'deterministic_fallback',
      now(),
      now(),
      'spam_complaint',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint complained without provider_message_id under this tip'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at, last_error, last_event_at
    ) values (
      'e2a00000-0000-4000-8000-000000000001',
      'e2a00000-0000-4000-8000-000000000017',
      'e2a00000-0000-4000-8000-000000000027',
      0, 'suppressed',
      'Hello from Mise',
      'Body text for suppressed provider-id evidence explicit null suppressed case.',
      '<p>Body html for suppressed provider-id evidence explicit null suppressed case.</p>',
      'Personalized for Lead Seven Suppressed Provider Id Kitchen',
      'deterministic_fallback',
      null,
      now(),
      now(),
      'provider_suppression',
      now()
    )
  $sql$),
  'Outreach message provider message id is required for suppressed status',
  'direct outreach_messages insert cannot mint suppressed status with explicit null provider_message_id'
);

-- Soft contested merge with #1352 / #1328 / ready #1663 / #1337 / ready #1665:
-- stamp provider_message_id, sent_at, and approved_at on the sent row used
-- for the webhook UPDATE escape so those tips do not break this fixture.
insert into public.outreach_messages (
  campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider,
  provider_message_id, sent_at, approved_at
) values (
  'e2a00000-0000-4000-8000-000000000001',
  'e2a00000-0000-4000-8000-000000000018',
  'e2a00000-0000-4000-8000-000000000028',
  0, 'sent',
  'Hello from Mise',
  'Body text for suppressed provider-id evidence webhook update case.',
  '<p>Body html for suppressed provider-id evidence webhook update case.</p>',
  'Personalized for Lead Eight Suppressed Provider Id Kitchen',
  'deterministic_fallback',
  'provider-message-suppressed-provider-id-webhook-update',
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
    where enrollment_id = 'e2a00000-0000-4000-8000-000000000028'
      and status = 'sent'
      and provider_message_id is not null
  $sql$),
  null,
  'webhook suppressed UPDATE that retains provider_message_id remains allowed (INSERT-only tip)'
);

-- Soft contested merge with #1357 / ready #1678: stamp last_error on cancelled
-- leave-alone so those tips do not shadow a leave-alone success under this tip.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error
    ) values (
      'e2a00000-0000-4000-8000-000000000001',
      'e2a00000-0000-4000-8000-000000000019',
      'e2a00000-0000-4000-8000-000000000029',
      0, 'cancelled',
      'Hello from Mise',
      'Body text for suppressed provider-id evidence cancelled leave-alone case.',
      '<p>Body html for suppressed provider-id evidence cancelled leave-alone case.</p>',
      'Personalized for Lead Nine Suppressed Provider Id Kitchen',
      'deterministic_fallback',
      'recipient_unsubscribed'
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint cancelled without provider_message_id under this tip'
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
      'e2a00000-0000-4000-8000-000000000001',
      'e2a00000-0000-4000-8000-00000000001a',
      'e2a00000-0000-4000-8000-00000000002a',
      0, 'failed',
      'Hello from Mise',
      'Body text for suppressed provider-id evidence failed leave-alone case.',
      '<p>Body html for suppressed provider-id evidence failed leave-alone case.</p>',
      'Personalized for Lead Ten Suppressed Provider Id Kitchen',
      'deterministic_fallback',
      'provider_delivery_failed',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint failed without provider_message_id under this tip'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error
    ) values (
      'e2a00000-0000-4000-8000-000000000001',
      'e2a00000-0000-4000-8000-00000000001b',
      'e2a00000-0000-4000-8000-00000000002b',
      0, 'send_unknown',
      'Hello from Mise',
      'Body text for suppressed provider-id evidence send_unknown leave-alone case.',
      '<p>Body html for suppressed provider-id evidence send_unknown leave-alone case.</p>',
      'Personalized for Lead Eleven Suppressed Provider Id Kitchen',
      'deterministic_fallback',
      'provider_send_unknown'
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint send_unknown without provider_message_id under this tip'
);

select * from finish();
rollback;
