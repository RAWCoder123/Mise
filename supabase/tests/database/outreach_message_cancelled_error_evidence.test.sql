create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_message_cancelled_error_evidence.test.sql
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
  'c0000000-0000-4000-8000-000000000001',
  'Outreach Cancelled Error Evidence Campaign',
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
  ('c0000000-0000-4000-8000-000000000011', 'Lead One Kitchen',
   'lead-one-cancelled-error@mise.test', 'https://example.com/lead-one',
   'public_business_contact', 'new'),
  ('c0000000-0000-4000-8000-000000000012', 'Lead Two Kitchen',
   'lead-two-cancelled-error@mise.test', 'https://example.com/lead-two',
   'public_business_contact', 'new'),
  ('c0000000-0000-4000-8000-000000000013', 'Lead Three Kitchen',
   'lead-three-cancelled-error@mise.test', 'https://example.com/lead-three',
   'public_business_contact', 'new'),
  ('c0000000-0000-4000-8000-000000000014', 'Lead Four Kitchen',
   'lead-four-cancelled-error@mise.test', 'https://example.com/lead-four',
   'public_business_contact', 'new'),
  ('c0000000-0000-4000-8000-000000000015', 'Lead Five Kitchen',
   'lead-five-cancelled-error@mise.test', 'https://example.com/lead-five',
   'public_business_contact', 'new'),
  ('c0000000-0000-4000-8000-000000000016', 'Lead Six Kitchen',
   'lead-six-cancelled-error@mise.test', 'https://example.com/lead-six',
   'public_business_contact', 'new'),
  ('c0000000-0000-4000-8000-000000000017', 'Lead Seven Kitchen',
   'lead-seven-cancelled-error@mise.test', 'https://example.com/lead-seven',
   'public_business_contact', 'new');

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values
  ('c0000000-0000-4000-8000-000000000021',
   'c0000000-0000-4000-8000-000000000001',
   'c0000000-0000-4000-8000-000000000011', 'queued'),
  ('c0000000-0000-4000-8000-000000000022',
   'c0000000-0000-4000-8000-000000000001',
   'c0000000-0000-4000-8000-000000000012', 'queued'),
  ('c0000000-0000-4000-8000-000000000023',
   'c0000000-0000-4000-8000-000000000001',
   'c0000000-0000-4000-8000-000000000013', 'queued'),
  ('c0000000-0000-4000-8000-000000000024',
   'c0000000-0000-4000-8000-000000000001',
   'c0000000-0000-4000-8000-000000000014', 'queued'),
  ('c0000000-0000-4000-8000-000000000025',
   'c0000000-0000-4000-8000-000000000001',
   'c0000000-0000-4000-8000-000000000015', 'queued'),
  ('c0000000-0000-4000-8000-000000000026',
   'c0000000-0000-4000-8000-000000000001',
   'c0000000-0000-4000-8000-000000000016', 'queued'),
  ('c0000000-0000-4000-8000-000000000027',
   'c0000000-0000-4000-8000-000000000001',
   'c0000000-0000-4000-8000-000000000017', 'queued');

select has_function(
  'private',
  'enforce_outreach_message_cancelled_error_evidence',
  'outreach message cancelled error evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider
    ) values (
      'c0000000-0000-4000-8000-000000000001',
      'c0000000-0000-4000-8000-000000000011',
      'c0000000-0000-4000-8000-000000000021',
      0, 'cancelled',
      'Hello from Mise',
      'Body text for cancelled error evidence null case.',
      '<p>Body html for cancelled error evidence null case.</p>',
      'Personalized for Lead One Kitchen',
      'deterministic_fallback'
    )
  $sql$),
  'Outreach message cancellation evidence is required',
  'direct outreach_messages insert cannot mint cancelled status without last_error'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error
    ) values (
      'c0000000-0000-4000-8000-000000000001',
      'c0000000-0000-4000-8000-000000000012',
      'c0000000-0000-4000-8000-000000000022',
      0, 'cancelled',
      'Hello from Mise',
      'Body text for cancelled error evidence blank case.',
      '<p>Body html for cancelled error evidence blank case.</p>',
      'Personalized for Lead Two Kitchen',
      'deterministic_fallback',
      '   '
    )
  $sql$),
  'Outreach message cancellation evidence is required',
  'direct outreach_messages insert cannot mint cancelled status with blank last_error'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error
    ) values (
      'c0000000-0000-4000-8000-000000000001',
      'c0000000-0000-4000-8000-000000000013',
      'c0000000-0000-4000-8000-000000000023',
      0, 'cancelled',
      'Hello from Mise',
      'Body text for cancelled error evidence stamped case.',
      '<p>Body html for cancelled error evidence stamped case.</p>',
      'Personalized for Lead Three Kitchen',
      'deterministic_fallback',
      'recipient_unsubscribed'
    )
  $sql$),
  null,
  'direct outreach_messages insert with last_error remains allowed for cancelled status'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider
    ) values (
      'c0000000-0000-4000-8000-000000000001',
      'c0000000-0000-4000-8000-000000000014',
      'c0000000-0000-4000-8000-000000000024',
      0, 'draft',
      'Hello from Mise',
      'Body text for cancelled error evidence draft case.',
      '<p>Body html for cancelled error evidence draft case.</p>',
      'Personalized for Lead Four Kitchen',
      'deterministic_fallback'
    )
  $sql$),
  null,
  'direct outreach_messages insert can open draft without cancellation evidence'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id, sent_at, approved_at
    ) values (
      'c0000000-0000-4000-8000-000000000001',
      'c0000000-0000-4000-8000-000000000015',
      'c0000000-0000-4000-8000-000000000025',
      0, 'sent',
      'Hello from Mise',
      'Body text for cancelled error evidence sent case.',
      '<p>Body html for cancelled error evidence sent case.</p>',
      'Personalized for Lead Five Kitchen',
      'deterministic_fallback',
      'provider-message-cancelled-error-sent',
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint sent status without cancellation evidence'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      last_error, last_event_at
    ) values (
      'c0000000-0000-4000-8000-000000000001',
      'c0000000-0000-4000-8000-000000000016',
      'c0000000-0000-4000-8000-000000000026',
      0, 'failed',
      'Hello from Mise',
      'Body text for cancelled error evidence failed leave-alone.',
      '<p>Body html for cancelled error evidence failed leave-alone.</p>',
      'Personalized for Lead Six Kitchen',
      'deterministic_fallback',
      'resend_http_500',
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint failed with failure text without cancellation tip firing'
);

insert into public.outreach_messages (
  id, campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider
) values (
  'c0000000-0000-4000-8000-000000000031',
  'c0000000-0000-4000-8000-000000000001',
  'c0000000-0000-4000-8000-000000000017',
  'c0000000-0000-4000-8000-000000000027',
  0, 'draft',
  'Hello from Mise',
  'Body text for cancelled error evidence update escape.',
  '<p>Body html for cancelled error evidence update escape.</p>',
  'Personalized for Lead Seven Kitchen',
  'deterministic_fallback'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set status = 'cancelled',
      last_error = 'reply_received',
      updated_at = now()
    where id = 'c0000000-0000-4000-8000-000000000031'
      and status = 'draft'
  $sql$),
  null,
  'cancellation UPDATE with evidence remains allowed (INSERT-only tip)'
);

-- Second UPDATE escape: reuse the draft insert that was allowed above
-- (Lead Four / enrollment 024) and cancel it without last_error.
select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set status = 'cancelled',
      updated_at = now()
    where enrollment_id = 'c0000000-0000-4000-8000-000000000024'
      and status = 'draft'
  $sql$),
  null,
  'cancellation UPDATE without last_error remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
