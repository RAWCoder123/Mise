create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_message_suppression_error_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(11);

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
  'e2500000-0000-4000-8000-000000000001',
  'Outreach Suppression Error Evidence Campaign',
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
  ('e2500000-0000-4000-8000-000000000011', 'Lead One Suppression Kitchen',
   'lead-one-suppression-error@mise.test', 'https://example.com/lead-one',
   'public_business_contact', 'new'),
  ('e2500000-0000-4000-8000-000000000012', 'Lead Two Suppression Kitchen',
   'lead-two-suppression-error@mise.test', 'https://example.com/lead-two',
   'public_business_contact', 'new'),
  ('e2500000-0000-4000-8000-000000000013', 'Lead Three Suppression Kitchen',
   'lead-three-suppression-error@mise.test', 'https://example.com/lead-three',
   'public_business_contact', 'new'),
  ('e2500000-0000-4000-8000-000000000014', 'Lead Four Suppression Kitchen',
   'lead-four-suppression-error@mise.test', 'https://example.com/lead-four',
   'public_business_contact', 'new'),
  ('e2500000-0000-4000-8000-000000000015', 'Lead Five Suppression Kitchen',
   'lead-five-suppression-error@mise.test', 'https://example.com/lead-five',
   'public_business_contact', 'new'),
  ('e2500000-0000-4000-8000-000000000016', 'Lead Six Suppression Kitchen',
   'lead-six-suppression-error@mise.test', 'https://example.com/lead-six',
   'public_business_contact', 'new'),
  ('e2500000-0000-4000-8000-000000000017', 'Lead Seven Suppression Kitchen',
   'lead-seven-suppression-error@mise.test', 'https://example.com/lead-seven',
   'public_business_contact', 'new'),
  ('e2500000-0000-4000-8000-000000000018', 'Lead Eight Suppression Kitchen',
   'lead-eight-suppression-error@mise.test', 'https://example.com/lead-eight',
   'public_business_contact', 'new'),
  ('e2500000-0000-4000-8000-000000000019', 'Lead Nine Suppression Kitchen',
   'lead-nine-suppression-error@mise.test', 'https://example.com/lead-nine',
   'public_business_contact', 'new'),
  ('e2500000-0000-4000-8000-00000000001a', 'Lead Ten Suppression Kitchen',
   'lead-ten-suppression-error@mise.test', 'https://example.com/lead-ten',
   'public_business_contact', 'new');

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values
  ('e2500000-0000-4000-8000-000000000021',
   'e2500000-0000-4000-8000-000000000001',
   'e2500000-0000-4000-8000-000000000011', 'queued'),
  ('e2500000-0000-4000-8000-000000000022',
   'e2500000-0000-4000-8000-000000000001',
   'e2500000-0000-4000-8000-000000000012', 'queued'),
  ('e2500000-0000-4000-8000-000000000023',
   'e2500000-0000-4000-8000-000000000001',
   'e2500000-0000-4000-8000-000000000013', 'queued'),
  ('e2500000-0000-4000-8000-000000000024',
   'e2500000-0000-4000-8000-000000000001',
   'e2500000-0000-4000-8000-000000000014', 'queued'),
  ('e2500000-0000-4000-8000-000000000025',
   'e2500000-0000-4000-8000-000000000001',
   'e2500000-0000-4000-8000-000000000015', 'queued'),
  ('e2500000-0000-4000-8000-000000000026',
   'e2500000-0000-4000-8000-000000000001',
   'e2500000-0000-4000-8000-000000000016', 'queued'),
  ('e2500000-0000-4000-8000-000000000027',
   'e2500000-0000-4000-8000-000000000001',
   'e2500000-0000-4000-8000-000000000017', 'queued'),
  ('e2500000-0000-4000-8000-000000000028',
   'e2500000-0000-4000-8000-000000000001',
   'e2500000-0000-4000-8000-000000000018', 'queued'),
  ('e2500000-0000-4000-8000-000000000029',
   'e2500000-0000-4000-8000-000000000001',
   'e2500000-0000-4000-8000-000000000019', 'queued'),
  ('e2500000-0000-4000-8000-00000000002a',
   'e2500000-0000-4000-8000-000000000001',
   'e2500000-0000-4000-8000-00000000001a', 'queued');

select has_function(
  'private',
  'enforce_outreach_message_suppression_error_evidence',
  'outreach message suppression error evidence guard exists'
);

-- Soft contested merge with tip #1773 / #1774: stamp provider_message_id,
-- sent_at, approved_at, and last_event_at on bounce/complaint fail fixtures so
-- those tip guards do not shadow the exact suppression last_error error.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at, last_event_at
    ) values (
      'e2500000-0000-4000-8000-000000000001',
      'e2500000-0000-4000-8000-000000000011',
      'e2500000-0000-4000-8000-000000000021',
      0, 'bounced',
      'Hello from Mise',
      'Body text for suppression error evidence null bounced case.',
      '<p>Body html for suppression error evidence null bounced case.</p>',
      'Personalized for Lead One Suppression Kitchen',
      'deterministic_fallback',
      'provider-message-suppression-error-null-bounced',
      now(),
      now(),
      now()
    )
  $sql$),
  'Outreach message suppression evidence is required',
  'direct outreach_messages insert cannot mint bounced status without last_error'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at, last_error, last_event_at
    ) values (
      'e2500000-0000-4000-8000-000000000001',
      'e2500000-0000-4000-8000-000000000012',
      'e2500000-0000-4000-8000-000000000022',
      0, 'complained',
      'Hello from Mise',
      'Body text for suppression error evidence blank complained case.',
      '<p>Body html for suppression error evidence blank complained case.</p>',
      'Personalized for Lead Two Suppression Kitchen',
      'deterministic_fallback',
      'provider-message-suppression-error-blank-complained',
      now(),
      now(),
      '   ',
      now()
    )
  $sql$),
  'Outreach message suppression evidence is required',
  'direct outreach_messages insert cannot mint complained status with blank last_error'
);

-- Soft contested merge with tip #1776 / #1777: stamp provider_message_id,
-- sent_at, approved_at, and last_event_at on suppressed fail fixtures so those
-- tip guards do not shadow the exact suppression last_error error.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at, last_event_at
    ) values (
      'e2500000-0000-4000-8000-000000000001',
      'e2500000-0000-4000-8000-000000000013',
      'e2500000-0000-4000-8000-000000000023',
      0, 'suppressed',
      'Hello from Mise',
      'Body text for suppression error evidence null suppressed case.',
      '<p>Body html for suppression error evidence null suppressed case.</p>',
      'Personalized for Lead Three Suppression Kitchen',
      'deterministic_fallback',
      'provider-message-suppression-error-null-suppressed',
      now(),
      now(),
      now()
    )
  $sql$),
  'Outreach message suppression evidence is required',
  'direct outreach_messages insert cannot mint suppressed status without last_error'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at, last_error, last_event_at
    ) values (
      'e2500000-0000-4000-8000-000000000001',
      'e2500000-0000-4000-8000-000000000014',
      'e2500000-0000-4000-8000-000000000024',
      0, 'bounced',
      'Hello from Mise',
      'Body text for suppression error evidence stamped bounced case.',
      '<p>Body html for suppression error evidence stamped bounced case.</p>',
      'Personalized for Lead Four Suppression Kitchen',
      'deterministic_fallback',
      'provider-message-suppression-error-stamped-bounced',
      now(),
      now(),
      'hard_bounce',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert with last_error remains allowed for bounced status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at, last_error, last_event_at
    ) values (
      'e2500000-0000-4000-8000-000000000001',
      'e2500000-0000-4000-8000-000000000015',
      'e2500000-0000-4000-8000-000000000025',
      0, 'complained',
      'Hello from Mise',
      'Body text for suppression error evidence stamped complained case.',
      '<p>Body html for suppression error evidence stamped complained case.</p>',
      'Personalized for Lead Five Suppression Kitchen',
      'deterministic_fallback',
      'provider-message-suppression-error-stamped-complained',
      now(),
      now(),
      'spam_complaint',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert with last_error remains allowed for complained status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at, last_error, last_event_at
    ) values (
      'e2500000-0000-4000-8000-000000000001',
      'e2500000-0000-4000-8000-000000000016',
      'e2500000-0000-4000-8000-000000000026',
      0, 'suppressed',
      'Hello from Mise',
      'Body text for suppression error evidence stamped suppressed case.',
      '<p>Body html for suppression error evidence stamped suppressed case.</p>',
      'Personalized for Lead Six Suppression Kitchen',
      'deterministic_fallback',
      'provider-message-suppression-error-stamped-suppressed',
      now(),
      now(),
      'provider_suppression',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert with last_error remains allowed for suppressed status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider
    ) values (
      'e2500000-0000-4000-8000-000000000001',
      'e2500000-0000-4000-8000-000000000017',
      'e2500000-0000-4000-8000-000000000027',
      0, 'draft',
      'Hello from Mise',
      'Body text for suppression error evidence draft case.',
      '<p>Body html for suppression error evidence draft case.</p>',
      'Personalized for Lead Seven Suppression Kitchen',
      'deterministic_fallback'
    )
  $sql$),
  null,
  'direct outreach_messages insert can open draft without suppression evidence'
);

-- Soft contested merge with tip #1775: stamp provider_message_id and sent_at
-- on delivered leave-alone. Leave last_error null — delivered is outside this
-- tip. Stamp last_event_at for coexistence with #1341 / ready #1666.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at, last_event_at
    ) values (
      'e2500000-0000-4000-8000-000000000001',
      'e2500000-0000-4000-8000-000000000018',
      'e2500000-0000-4000-8000-000000000028',
      0, 'delivered',
      'Hello from Mise',
      'Body text for suppression error evidence delivered without reason.',
      '<p>Body html for suppression error evidence delivered without reason.</p>',
      'Personalized for Lead Eight Suppression Kitchen',
      'deterministic_fallback',
      'provider-message-suppression-error-evidence-delivered',
      now(),
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint delivered status without last_error'
);

-- Soft contested merge with tip #1775: stamp provider_message_id, sent_at, and
-- approved_at on sent UPDATE bases so sent/delivered provider_message_id does
-- not shadow this tip's INSERT-only boundary.
insert into public.outreach_messages (
  id, campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider,
  provider_message_id, sent_at, approved_at
) values (
  'e2500000-0000-4000-8000-000000000031',
  'e2500000-0000-4000-8000-000000000001',
  'e2500000-0000-4000-8000-000000000019',
  'e2500000-0000-4000-8000-000000000029',
  0, 'sent',
  'Hello from Mise',
  'Body text for suppression error evidence update escape with reason.',
  '<p>Body html for suppression error evidence update escape with reason.</p>',
  'Personalized for Lead Nine Suppression Kitchen',
  'deterministic_fallback',
  'provider-message-suppression-error-update-base',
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
    where id = 'e2500000-0000-4000-8000-000000000031'
      and status = 'sent'
  $sql$),
  null,
  'webhook UPDATE with last_error remains allowed (INSERT-only tip)'
);

insert into public.outreach_messages (
  id, campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider,
  provider_message_id, sent_at, approved_at
) values (
  'e2500000-0000-4000-8000-000000000032',
  'e2500000-0000-4000-8000-000000000001',
  'e2500000-0000-4000-8000-00000000001a',
  'e2500000-0000-4000-8000-00000000002a',
  0, 'sent',
  'Hello from Mise',
  'Body text for suppression error evidence update escape without reason.',
  '<p>Body html for suppression error evidence update escape without reason.</p>',
  'Personalized for Lead Ten Suppression Kitchen',
  'deterministic_fallback',
  'provider-message-suppression-error-update-null',
  now(),
  now()
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set status = 'bounced',
      last_event_at = now(),
      updated_at = now()
    where id = 'e2500000-0000-4000-8000-000000000032'
      and status = 'sent'
      and last_error is null
  $sql$),
  null,
  'webhook UPDATE without last_error remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
