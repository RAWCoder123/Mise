create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_message_provider_id_evidence.test.sql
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
  'e2800000-0000-4000-8000-000000000001',
  'Outreach Provider-Id Evidence Campaign',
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
  ('e2800000-0000-4000-8000-000000000011', 'Lead One Provider Id Kitchen',
   'lead-one-provider-id@mise.test', 'https://example.com/lead-one',
   'public_business_contact', 'new'),
  ('e2800000-0000-4000-8000-000000000012', 'Lead Two Provider Id Kitchen',
   'lead-two-provider-id@mise.test', 'https://example.com/lead-two',
   'public_business_contact', 'new'),
  ('e2800000-0000-4000-8000-000000000013', 'Lead Three Provider Id Kitchen',
   'lead-three-provider-id@mise.test', 'https://example.com/lead-three',
   'public_business_contact', 'new'),
  ('e2800000-0000-4000-8000-000000000014', 'Lead Four Provider Id Kitchen',
   'lead-four-provider-id@mise.test', 'https://example.com/lead-four',
   'public_business_contact', 'new'),
  ('e2800000-0000-4000-8000-000000000015', 'Lead Five Provider Id Kitchen',
   'lead-five-provider-id@mise.test', 'https://example.com/lead-five',
   'public_business_contact', 'new'),
  ('e2800000-0000-4000-8000-000000000016', 'Lead Six Provider Id Kitchen',
   'lead-six-provider-id@mise.test', 'https://example.com/lead-six',
   'public_business_contact', 'new'),
  ('e2800000-0000-4000-8000-000000000017', 'Lead Seven Provider Id Kitchen',
   'lead-seven-provider-id@mise.test', 'https://example.com/lead-seven',
   'public_business_contact', 'new'),
  ('e2800000-0000-4000-8000-000000000018', 'Lead Eight Provider Id Kitchen',
   'lead-eight-provider-id@mise.test', 'https://example.com/lead-eight',
   'public_business_contact', 'new'),
  ('e2800000-0000-4000-8000-000000000019', 'Lead Nine Provider Id Kitchen',
   'lead-nine-provider-id@mise.test', 'https://example.com/lead-nine',
   'public_business_contact', 'new'),
  ('e2800000-0000-4000-8000-00000000001a', 'Lead Ten Provider Id Kitchen',
   'lead-ten-provider-id@mise.test', 'https://example.com/lead-ten',
   'public_business_contact', 'new'),
  ('e2800000-0000-4000-8000-00000000001b', 'Lead Eleven Provider Id Kitchen',
   'lead-eleven-provider-id@mise.test', 'https://example.com/lead-eleven',
   'public_business_contact', 'new');

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values
  ('e2800000-0000-4000-8000-000000000021',
   'e2800000-0000-4000-8000-000000000001',
   'e2800000-0000-4000-8000-000000000011', 'queued'),
  ('e2800000-0000-4000-8000-000000000022',
   'e2800000-0000-4000-8000-000000000001',
   'e2800000-0000-4000-8000-000000000012', 'queued'),
  ('e2800000-0000-4000-8000-000000000023',
   'e2800000-0000-4000-8000-000000000001',
   'e2800000-0000-4000-8000-000000000013', 'queued'),
  ('e2800000-0000-4000-8000-000000000024',
   'e2800000-0000-4000-8000-000000000001',
   'e2800000-0000-4000-8000-000000000014', 'queued'),
  ('e2800000-0000-4000-8000-000000000025',
   'e2800000-0000-4000-8000-000000000001',
   'e2800000-0000-4000-8000-000000000015', 'queued'),
  ('e2800000-0000-4000-8000-000000000026',
   'e2800000-0000-4000-8000-000000000001',
   'e2800000-0000-4000-8000-000000000016', 'queued'),
  ('e2800000-0000-4000-8000-000000000027',
   'e2800000-0000-4000-8000-000000000001',
   'e2800000-0000-4000-8000-000000000017', 'queued'),
  ('e2800000-0000-4000-8000-000000000028',
   'e2800000-0000-4000-8000-000000000001',
   'e2800000-0000-4000-8000-000000000018', 'queued'),
  ('e2800000-0000-4000-8000-000000000029',
   'e2800000-0000-4000-8000-000000000001',
   'e2800000-0000-4000-8000-000000000019', 'queued'),
  ('e2800000-0000-4000-8000-00000000002a',
   'e2800000-0000-4000-8000-000000000001',
   'e2800000-0000-4000-8000-00000000001a', 'queued'),
  ('e2800000-0000-4000-8000-00000000002b',
   'e2800000-0000-4000-8000-000000000001',
   'e2800000-0000-4000-8000-00000000001b', 'queued');

select has_function(
  'private',
  'enforce_outreach_message_provider_id_evidence',
  'outreach message provider_message_id evidence guard exists'
);

-- Soft contested merge with #1328 / ready #1663 / #1337 / ready #1665 /
-- #1341 / ready #1666: stamp sent_at, approved_at, and (for delivered)
-- last_event_at on fail fixtures so those tips do not shadow this tip's
-- exact error when they land alongside this INSERT-only tip.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      sent_at, approved_at
    ) values (
      'e2800000-0000-4000-8000-000000000001',
      'e2800000-0000-4000-8000-000000000011',
      'e2800000-0000-4000-8000-000000000021',
      0, 'sent',
      'Hello from Mise',
      'Body text for provider-id evidence null sent case.',
      '<p>Body html for provider-id evidence null sent case.</p>',
      'Personalized for Lead One Provider Id Kitchen',
      'deterministic_fallback',
      now(),
      now()
    )
  $sql$),
  'Outreach message provider message id is required for sent or delivered status',
  'direct outreach_messages insert cannot mint sent status without provider_message_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      sent_at, approved_at, last_event_at
    ) values (
      'e2800000-0000-4000-8000-000000000001',
      'e2800000-0000-4000-8000-000000000012',
      'e2800000-0000-4000-8000-000000000022',
      0, 'delivered',
      'Hello from Mise',
      'Body text for provider-id evidence null delivered case.',
      '<p>Body html for provider-id evidence null delivered case.</p>',
      'Personalized for Lead Two Provider Id Kitchen',
      'deterministic_fallback',
      now(),
      now(),
      now()
    )
  $sql$),
  'Outreach message provider message id is required for sent or delivered status',
  'direct outreach_messages insert cannot mint delivered status without provider_message_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at
    ) values (
      'e2800000-0000-4000-8000-000000000001',
      'e2800000-0000-4000-8000-000000000013',
      'e2800000-0000-4000-8000-000000000023',
      0, 'sent',
      'Hello from Mise',
      'Body text for provider-id evidence blank sent case.',
      '<p>Body html for provider-id evidence blank sent case.</p>',
      'Personalized for Lead Three Provider Id Kitchen',
      'deterministic_fallback',
      '   ',
      now(),
      now()
    )
  $sql$),
  'Outreach message provider message id is required for sent or delivered status',
  'direct outreach_messages insert cannot mint sent status with blank provider_message_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at
    ) values (
      'e2800000-0000-4000-8000-000000000001',
      'e2800000-0000-4000-8000-000000000014',
      'e2800000-0000-4000-8000-000000000024',
      0, 'sent',
      'Hello from Mise',
      'Body text for provider-id evidence stamped sent case.',
      '<p>Body html for provider-id evidence stamped sent case.</p>',
      'Personalized for Lead Four Provider Id Kitchen',
      'deterministic_fallback',
      'provider-message-provider-id-evidence-sent',
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert with provider_message_id remains allowed for sent status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at, last_event_at
    ) values (
      'e2800000-0000-4000-8000-000000000001',
      'e2800000-0000-4000-8000-000000000015',
      'e2800000-0000-4000-8000-000000000025',
      0, 'delivered',
      'Hello from Mise',
      'Body text for provider-id evidence stamped delivered case.',
      '<p>Body html for provider-id evidence stamped delivered case.</p>',
      'Personalized for Lead Five Provider Id Kitchen',
      'deterministic_fallback',
      'provider-message-provider-id-evidence-delivered',
      now(),
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert with provider_message_id remains allowed for delivered status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider
    ) values (
      'e2800000-0000-4000-8000-000000000001',
      'e2800000-0000-4000-8000-000000000016',
      'e2800000-0000-4000-8000-000000000026',
      0, 'draft',
      'Hello from Mise',
      'Body text for provider-id evidence draft case.',
      '<p>Body html for provider-id evidence draft case.</p>',
      'Personalized for Lead Six Provider Id Kitchen',
      'deterministic_fallback'
    )
  $sql$),
  null,
  'direct outreach_messages insert can open draft without provider_message_id'
);

-- Soft contested merge with #1326 / ready #1661 / #1341 / ready #1666: stamp
-- last_error and last_event_at on failed leave-alone so those tips do not
-- shadow this tip's leave-alone boundary.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error, last_event_at
    ) values (
      'e2800000-0000-4000-8000-000000000001',
      'e2800000-0000-4000-8000-000000000017',
      'e2800000-0000-4000-8000-000000000027',
      0, 'failed',
      'Hello from Mise',
      'Body text for provider-id evidence failed leave-alone case.',
      '<p>Body html for provider-id evidence failed leave-alone case.</p>',
      'Personalized for Lead Seven Provider Id Kitchen',
      'deterministic_fallback',
      'resend_http_500',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint failed without provider_message_id under this tip'
);

insert into public.outreach_messages (
  id, campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider
) values (
  'e2800000-0000-4000-8000-000000000031',
  'e2800000-0000-4000-8000-000000000001',
  'e2800000-0000-4000-8000-000000000018',
  'e2800000-0000-4000-8000-000000000028',
  0, 'draft',
  'Hello from Mise',
  'Body text for provider-id evidence update escape with id.',
  '<p>Body html for provider-id evidence update escape with id.</p>',
  'Personalized for Lead Eight Provider Id Kitchen',
  'deterministic_fallback'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set status = 'sent',
      provider_message_id = 'provider-message-provider-id-update-with-id',
      sent_at = now(),
      approved_at = now(),
      updated_at = now()
    where id = 'e2800000-0000-4000-8000-000000000031'
      and status = 'draft'
  $sql$),
  null,
  'mark-sent UPDATE with provider_message_id remains allowed (INSERT-only tip)'
);

-- Second UPDATE escape: reuse the draft insert that was allowed above
-- (Lead Six / enrollment 026) and mark it sent without provider_message_id.
select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set status = 'sent',
      sent_at = now(),
      approved_at = now(),
      updated_at = now()
    where enrollment_id = 'e2800000-0000-4000-8000-000000000026'
      and status = 'draft'
  $sql$),
  null,
  'mark-sent UPDATE without provider_message_id remains allowed (INSERT-only tip)'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at
    ) values (
      'e2800000-0000-4000-8000-000000000001',
      'e2800000-0000-4000-8000-000000000019',
      'e2800000-0000-4000-8000-000000000029',
      0, 'sent',
      'Hello from Mise',
      'Body text for provider-id evidence explicit null sent case.',
      '<p>Body html for provider-id evidence explicit null sent case.</p>',
      'Personalized for Lead Nine Provider Id Kitchen',
      'deterministic_fallback',
      null,
      now(),
      now()
    )
  $sql$),
  'Outreach message provider message id is required for sent or delivered status',
  'direct outreach_messages insert cannot mint sent status with explicit null provider_message_id'
);

-- Soft contested merge with #1326 / ready #1661: stamp non-blank last_error on
-- send_unknown leave-alone so that tip does not shadow this tip's leave-alone
-- boundary. Leave bounced / complained / suppressed without
-- provider_message_id under #1353 / #1682 / #1354 / #1681.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error
    ) values (
      'e2800000-0000-4000-8000-000000000001',
      'e2800000-0000-4000-8000-00000000001a',
      'e2800000-0000-4000-8000-00000000002a',
      0, 'send_unknown',
      'Hello from Mise',
      'Body text for provider-id evidence send_unknown leave-alone case.',
      '<p>Body html for provider-id evidence send_unknown leave-alone case.</p>',
      'Personalized for Lead Ten Provider Id Kitchen',
      'deterministic_fallback',
      'provider_response_unknown'
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint send_unknown without provider_message_id under this tip'
);

select * from finish();
rollback;
