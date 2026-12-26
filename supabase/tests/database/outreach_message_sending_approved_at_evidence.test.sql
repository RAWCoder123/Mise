create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_message_sending_approved_at_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(9);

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
  'd1100000-0000-4000-8000-000000000001',
  'Outreach Sending Approved-At Evidence Campaign',
  'Mise Ops',
  'ops-sending-approved-at@mise.test',
  'ops-sending-approved-at@mise.test',
  '100 Kitchen Lane, Austin, TX 78701',
  'Independent restaurants that need inventory ops',
  'Calm operating intelligence for independent restaurants',
  'draft'
);

insert into public.outreach_leads (
  id, business_name, email, source_url, contact_basis, status
) values
  ('d1100000-0000-4000-8000-000000000011', 'Lead One Sending Approved At Kitchen',
   'lead-one-sending-approved-at@mise.test', 'https://example.com/lead-one-sending-approved-at',
   'public_business_contact', 'new'),
  ('d1100000-0000-4000-8000-000000000012', 'Lead Two Sending Approved At Kitchen',
   'lead-two-sending-approved-at@mise.test', 'https://example.com/lead-two-sending-approved-at',
   'public_business_contact', 'new'),
  ('d1100000-0000-4000-8000-000000000013', 'Lead Three Sending Approved At Kitchen',
   'lead-three-sending-approved-at@mise.test', 'https://example.com/lead-three-sending-approved-at',
   'public_business_contact', 'new'),
  ('d1100000-0000-4000-8000-000000000014', 'Lead Four Sending Approved At Kitchen',
   'lead-four-sending-approved-at@mise.test', 'https://example.com/lead-four-sending-approved-at',
   'public_business_contact', 'new'),
  ('d1100000-0000-4000-8000-000000000015', 'Lead Five Sending Approved At Kitchen',
   'lead-five-sending-approved-at@mise.test', 'https://example.com/lead-five-sending-approved-at',
   'public_business_contact', 'new'),
  ('d1100000-0000-4000-8000-000000000016', 'Lead Six Sending Approved At Kitchen',
   'lead-six-sending-approved-at@mise.test', 'https://example.com/lead-six-sending-approved-at',
   'public_business_contact', 'new'),
  ('d1100000-0000-4000-8000-000000000017', 'Lead Seven Sending Approved At Kitchen',
   'lead-seven-sending-approved-at@mise.test', 'https://example.com/lead-seven-sending-approved-at',
   'public_business_contact', 'new'),
  ('d1100000-0000-4000-8000-000000000018', 'Lead Eight Sending Approved At Kitchen',
   'lead-eight-sending-approved-at@mise.test', 'https://example.com/lead-eight-sending-approved-at',
   'public_business_contact', 'new');

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values
  ('d1100000-0000-4000-8000-000000000021',
   'd1100000-0000-4000-8000-000000000001',
   'd1100000-0000-4000-8000-000000000011', 'queued'),
  ('d1100000-0000-4000-8000-000000000022',
   'd1100000-0000-4000-8000-000000000001',
   'd1100000-0000-4000-8000-000000000012', 'queued'),
  ('d1100000-0000-4000-8000-000000000023',
   'd1100000-0000-4000-8000-000000000001',
   'd1100000-0000-4000-8000-000000000013', 'queued'),
  ('d1100000-0000-4000-8000-000000000024',
   'd1100000-0000-4000-8000-000000000001',
   'd1100000-0000-4000-8000-000000000014', 'queued'),
  ('d1100000-0000-4000-8000-000000000025',
   'd1100000-0000-4000-8000-000000000001',
   'd1100000-0000-4000-8000-000000000015', 'queued'),
  ('d1100000-0000-4000-8000-000000000026',
   'd1100000-0000-4000-8000-000000000001',
   'd1100000-0000-4000-8000-000000000016', 'queued'),
  ('d1100000-0000-4000-8000-000000000027',
   'd1100000-0000-4000-8000-000000000001',
   'd1100000-0000-4000-8000-000000000017', 'queued'),
  ('d1100000-0000-4000-8000-000000000028',
   'd1100000-0000-4000-8000-000000000001',
   'd1100000-0000-4000-8000-000000000018', 'queued');

select has_function(
  'private',
  'enforce_outreach_message_sending_approved_at_evidence',
  'outreach message sending approved_at evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider
    ) values (
      'd1100000-0000-4000-8000-000000000001',
      'd1100000-0000-4000-8000-000000000011',
      'd1100000-0000-4000-8000-000000000021',
      0, 'sending',
      'Hello from Mise',
      'Body text for sending approved_at evidence null case.',
      '<p>Body html for sending approved_at evidence null case.</p>',
      'Personalized for Lead One Sending Approved At Kitchen',
      'deterministic_fallback'
    )
  $sql$),
  'Outreach message sending approval time is required',
  'direct outreach_messages insert cannot mint sending status without approved_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      approved_at
    ) values (
      'd1100000-0000-4000-8000-000000000001',
      'd1100000-0000-4000-8000-000000000012',
      'd1100000-0000-4000-8000-000000000022',
      0, 'sending',
      'Hello from Mise',
      'Body text for sending approved_at evidence explicit null case.',
      '<p>Body html for sending approved_at evidence explicit null case.</p>',
      'Personalized for Lead Two Sending Approved At Kitchen',
      'deterministic_fallback',
      null
    )
  $sql$),
  'Outreach message sending approval time is required',
  'direct outreach_messages insert cannot mint sending status with explicit null approved_at'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      approved_at
    ) values (
      'd1100000-0000-4000-8000-000000000001',
      'd1100000-0000-4000-8000-000000000013',
      'd1100000-0000-4000-8000-000000000023',
      0, 'sending',
      'Hello from Mise',
      'Body text for sending approved_at evidence stamped case.',
      '<p>Body html for sending approved_at evidence stamped case.</p>',
      'Personalized for Lead Three Sending Approved At Kitchen',
      'deterministic_fallback',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert with approved_at remains allowed for sending status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider
    ) values (
      'd1100000-0000-4000-8000-000000000001',
      'd1100000-0000-4000-8000-000000000014',
      'd1100000-0000-4000-8000-000000000024',
      0, 'draft',
      'Hello from Mise',
      'Body text for sending approved_at evidence draft case.',
      '<p>Body html for sending approved_at evidence draft case.</p>',
      'Personalized for Lead Four Sending Approved At Kitchen',
      'deterministic_fallback'
    )
  $sql$),
  null,
  'direct outreach_messages insert can open draft without approval time'
);

insert into public.outreach_messages (
  id, campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider,
  approved_at
) values (
  'd1100000-0000-4000-8000-000000000031',
  'd1100000-0000-4000-8000-000000000001',
  'd1100000-0000-4000-8000-000000000015',
  'd1100000-0000-4000-8000-000000000025',
  0, 'approved',
  'Hello from Mise',
  'Body text for sending approved_at evidence update escape with time.',
  '<p>Body html for sending approved_at evidence update escape with time.</p>',
  'Personalized for Lead Five Sending Approved At Kitchen',
  'deterministic_fallback',
  now()
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set status = 'sending',
      attempt_count = 1,
      updated_at = now()
    where id = 'd1100000-0000-4000-8000-000000000031'
      and status = 'approved'
  $sql$),
  null,
  'mark-sending UPDATE with prior approved_at remains allowed (INSERT-only tip)'
);

insert into public.outreach_messages (
  id, campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider
) values (
  'd1100000-0000-4000-8000-000000000032',
  'd1100000-0000-4000-8000-000000000001',
  'd1100000-0000-4000-8000-000000000016',
  'd1100000-0000-4000-8000-000000000026',
  0, 'draft',
  'Hello from Mise',
  'Body text for sending approved_at evidence update escape without time.',
  '<p>Body html for sending approved_at evidence update escape without time.</p>',
  'Personalized for Lead Six Sending Approved At Kitchen',
  'deterministic_fallback'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set status = 'sending',
      attempt_count = 1,
      updated_at = now()
    where id = 'd1100000-0000-4000-8000-000000000032'
      and status = 'draft'
      and approved_at is null
  $sql$),
  null,
  'mark-sending UPDATE without approved_at remains allowed (INSERT-only tip)'
);

-- Soft-seq onto tip #1810: stamp last_error (#1806) and last_event_at
-- (#1808) on failed leave-alone. Tip siblings do not INSERT sending without
-- approved_at — no dual leave-alone fixture flip.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error, last_event_at
    ) values (
      'd1100000-0000-4000-8000-000000000001',
      'd1100000-0000-4000-8000-000000000017',
      'd1100000-0000-4000-8000-000000000027',
      0, 'failed',
      'Hello from Mise',
      'Body text for sending approved_at evidence failed without approval time.',
      '<p>Body html for sending approved_at evidence failed without approval time.</p>',
      'Personalized for Lead Seven Sending Approved At Kitchen',
      'deterministic_fallback',
      'resend_http_500',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint failed status without approval time'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      approved_at
    ) values (
      'd1100000-0000-4000-8000-000000000001',
      'd1100000-0000-4000-8000-000000000018',
      'd1100000-0000-4000-8000-000000000028',
      0, 'approved',
      'Hello from Mise',
      'Body text for sending approved_at evidence approved path.',
      '<p>Body html for sending approved_at evidence approved path.</p>',
      'Personalized for Lead Eight Sending Approved At Kitchen',
      'deterministic_fallback',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert with approved_at remains allowed for approved status'
);

select * from finish();
rollback;
