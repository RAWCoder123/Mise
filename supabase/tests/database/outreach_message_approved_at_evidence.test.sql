create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_message_approved_at_evidence.test.sql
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
  'd1000000-0000-4000-8000-000000000001',
  'Outreach Approved-At Evidence Campaign',
  'Mise Ops',
  'ops-approved-at@mise.test',
  'ops-approved-at@mise.test',
  '100 Kitchen Lane, Austin, TX 78701',
  'Independent restaurants that need inventory ops',
  'Calm operating intelligence for independent restaurants',
  'draft'
);

insert into public.outreach_leads (
  id, business_name, email, source_url, contact_basis, status
) values
  ('d1000000-0000-4000-8000-000000000011', 'Lead One Approved At Kitchen',
   'lead-one-approved-at-evidence@mise.test', 'https://example.com/lead-one-approved-at',
   'public_business_contact', 'new'),
  ('d1000000-0000-4000-8000-000000000012', 'Lead Two Approved At Kitchen',
   'lead-two-approved-at-evidence@mise.test', 'https://example.com/lead-two-approved-at',
   'public_business_contact', 'new'),
  ('d1000000-0000-4000-8000-000000000013', 'Lead Three Approved At Kitchen',
   'lead-three-approved-at-evidence@mise.test', 'https://example.com/lead-three-approved-at',
   'public_business_contact', 'new'),
  ('d1000000-0000-4000-8000-000000000014', 'Lead Four Approved At Kitchen',
   'lead-four-approved-at-evidence@mise.test', 'https://example.com/lead-four-approved-at',
   'public_business_contact', 'new'),
  ('d1000000-0000-4000-8000-000000000015', 'Lead Five Approved At Kitchen',
   'lead-five-approved-at-evidence@mise.test', 'https://example.com/lead-five-approved-at',
   'public_business_contact', 'new'),
  ('d1000000-0000-4000-8000-000000000016', 'Lead Six Approved At Kitchen',
   'lead-six-approved-at-evidence@mise.test', 'https://example.com/lead-six-approved-at',
   'public_business_contact', 'new'),
  ('d1000000-0000-4000-8000-000000000017', 'Lead Seven Approved At Kitchen',
   'lead-seven-approved-at-evidence@mise.test', 'https://example.com/lead-seven-approved-at',
   'public_business_contact', 'new');

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values
  ('d1000000-0000-4000-8000-000000000021',
   'd1000000-0000-4000-8000-000000000001',
   'd1000000-0000-4000-8000-000000000011', 'queued'),
  ('d1000000-0000-4000-8000-000000000022',
   'd1000000-0000-4000-8000-000000000001',
   'd1000000-0000-4000-8000-000000000012', 'queued'),
  ('d1000000-0000-4000-8000-000000000023',
   'd1000000-0000-4000-8000-000000000001',
   'd1000000-0000-4000-8000-000000000013', 'queued'),
  ('d1000000-0000-4000-8000-000000000024',
   'd1000000-0000-4000-8000-000000000001',
   'd1000000-0000-4000-8000-000000000014', 'queued'),
  ('d1000000-0000-4000-8000-000000000025',
   'd1000000-0000-4000-8000-000000000001',
   'd1000000-0000-4000-8000-000000000015', 'queued'),
  ('d1000000-0000-4000-8000-000000000026',
   'd1000000-0000-4000-8000-000000000001',
   'd1000000-0000-4000-8000-000000000016', 'queued'),
  ('d1000000-0000-4000-8000-000000000027',
   'd1000000-0000-4000-8000-000000000001',
   'd1000000-0000-4000-8000-000000000017', 'queued');

select has_function(
  'private',
  'enforce_outreach_message_approved_at_evidence',
  'outreach message approved_at evidence guard exists'
);

-- Soft-seq onto tip #1809: stamp provider_message_id (#1775) and sent_at
-- (#1809) so those tips do not shadow the exact approved_at error.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at
    ) values (
      'd1000000-0000-4000-8000-000000000001',
      'd1000000-0000-4000-8000-000000000011',
      'd1000000-0000-4000-8000-000000000021',
      0, 'sent',
      'Hello from Mise',
      'Body text for approved_at evidence null sent case.',
      '<p>Body html for approved_at evidence null sent case.</p>',
      'Personalized for Lead One Approved At Kitchen',
      'deterministic_fallback',
      'provider-message-approved-at-null-sent',
      now()
    )
  $sql$),
  'Outreach message approval time is required',
  'direct outreach_messages insert cannot mint sent status without approved_at'
);

-- Soft-seq onto tip #1809: stamp provider_message_id (#1775), sent_at
-- (#1809), and last_event_at (#1808) so those tips do not shadow the exact
-- approved_at error on delivered inserts.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, last_event_at
    ) values (
      'd1000000-0000-4000-8000-000000000001',
      'd1000000-0000-4000-8000-000000000012',
      'd1000000-0000-4000-8000-000000000022',
      0, 'delivered',
      'Hello from Mise',
      'Body text for approved_at evidence null delivered case.',
      '<p>Body html for approved_at evidence null delivered case.</p>',
      'Personalized for Lead Two Approved At Kitchen',
      'deterministic_fallback',
      'provider-message-approved-at-null-delivered',
      now(),
      now()
    )
  $sql$),
  'Outreach message approval time is required',
  'direct outreach_messages insert cannot mint delivered status without approved_at'
);

-- Soft-seq onto tip #1809: stamp provider_message_id (#1775) and sent_at
-- (#1809) on sent success.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at
    ) values (
      'd1000000-0000-4000-8000-000000000001',
      'd1000000-0000-4000-8000-000000000013',
      'd1000000-0000-4000-8000-000000000023',
      0, 'sent',
      'Hello from Mise',
      'Body text for approved_at evidence stamped sent case.',
      '<p>Body html for approved_at evidence stamped sent case.</p>',
      'Personalized for Lead Three Approved At Kitchen',
      'deterministic_fallback',
      'provider-message-approved-at-evidence-sent',
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert with approved_at remains allowed for sent status'
);

-- Soft-seq onto tip #1809: stamp provider_message_id (#1775), sent_at
-- (#1809), and last_event_at (#1808) on delivered success.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at, last_event_at
    ) values (
      'd1000000-0000-4000-8000-000000000001',
      'd1000000-0000-4000-8000-000000000014',
      'd1000000-0000-4000-8000-000000000024',
      0, 'delivered',
      'Hello from Mise',
      'Body text for approved_at evidence stamped delivered case.',
      '<p>Body html for approved_at evidence stamped delivered case.</p>',
      'Personalized for Lead Four Approved At Kitchen',
      'deterministic_fallback',
      'provider-message-approved-at-evidence-delivered',
      now(),
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert with approved_at remains allowed for delivered status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider
    ) values (
      'd1000000-0000-4000-8000-000000000001',
      'd1000000-0000-4000-8000-000000000015',
      'd1000000-0000-4000-8000-000000000025',
      0, 'draft',
      'Hello from Mise',
      'Body text for approved_at evidence draft case.',
      '<p>Body html for approved_at evidence draft case.</p>',
      'Personalized for Lead Five Approved At Kitchen',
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
  'd1000000-0000-4000-8000-000000000031',
  'd1000000-0000-4000-8000-000000000001',
  'd1000000-0000-4000-8000-000000000016',
  'd1000000-0000-4000-8000-000000000026',
  0, 'draft',
  'Hello from Mise',
  'Body text for approved_at evidence update escape with time.',
  '<p>Body html for approved_at evidence update escape with time.</p>',
  'Personalized for Lead Six Approved At Kitchen',
  'deterministic_fallback',
  now()
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set status = 'sent',
      provider_message_id = 'provider-message-approved-at-update-with-time',
      sent_at = now(),
      updated_at = now()
    where id = 'd1000000-0000-4000-8000-000000000031'
      and status = 'draft'
  $sql$),
  null,
  'mark-sent UPDATE with prior approved_at remains allowed (INSERT-only tip)'
);

-- Second UPDATE escape: reuse the draft insert that was allowed above
-- (Lead Five / enrollment 025) and mark it sent without approved_at.
select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set status = 'sent',
      provider_message_id = 'provider-message-approved-at-update-without-approval',
      sent_at = now(),
      updated_at = now()
    where enrollment_id = 'd1000000-0000-4000-8000-000000000025'
      and status = 'draft'
  $sql$),
  null,
  'mark-sent UPDATE without approved_at remains allowed (INSERT-only tip)'
);

-- Soft-seq onto tip #1809: stamp last_error (#1806) and last_event_at
-- (#1808) on failed leave-alone.
select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error, last_event_at
    ) values (
      'd1000000-0000-4000-8000-000000000001',
      'd1000000-0000-4000-8000-000000000017',
      'd1000000-0000-4000-8000-000000000027',
      0, 'failed',
      'Hello from Mise',
      'Body text for approved_at evidence failed without approval time.',
      '<p>Body html for approved_at evidence failed without approval time.</p>',
      'Personalized for Lead Seven Approved At Kitchen',
      'deterministic_fallback',
      'resend_http_500',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint failed status without approval time'
);

select * from finish();
rollback;
