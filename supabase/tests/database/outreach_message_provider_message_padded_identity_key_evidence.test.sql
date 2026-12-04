create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_message_provider_message_padded_identity_key_evidence.test.sql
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
  'a1800000-0000-4000-8000-000000000001',
  'Outreach Padded Provider Message Campaign',
  'Mise Ops',
  'ops-padded-provider-message@mise.test',
  'ops-padded-provider-message@mise.test',
  '100 Kitchen Lane, Austin, TX 78701',
  'Independent restaurants that need inventory ops',
  'Calm operating intelligence for independent restaurants',
  'draft'
);

insert into public.outreach_leads (
  id, business_name, email, source_url, contact_basis, status
) values
  ('a1800000-0000-4000-8000-000000000011', 'Lead One Padded Provider Message Kitchen',
   'lead-one-padded-provider-message@mise.test', 'https://example.com/lead-one-padded',
   'public_business_contact', 'new'),
  ('a1800000-0000-4000-8000-000000000012', 'Lead Two Padded Provider Message Kitchen',
   'lead-two-padded-provider-message@mise.test', 'https://example.com/lead-two-padded',
   'public_business_contact', 'new'),
  ('a1800000-0000-4000-8000-000000000013', 'Lead Three Padded Provider Message Kitchen',
   'lead-three-padded-provider-message@mise.test', 'https://example.com/lead-three-padded',
   'public_business_contact', 'new'),
  ('a1800000-0000-4000-8000-000000000014', 'Lead Four Padded Provider Message Kitchen',
   'lead-four-padded-provider-message@mise.test', 'https://example.com/lead-four-padded',
   'public_business_contact', 'new'),
  ('a1800000-0000-4000-8000-000000000015', 'Lead Five Padded Provider Message Kitchen',
   'lead-five-padded-provider-message@mise.test', 'https://example.com/lead-five-padded',
   'public_business_contact', 'new'),
  ('a1800000-0000-4000-8000-000000000016', 'Lead Six Padded Provider Message Kitchen',
   'lead-six-padded-provider-message@mise.test', 'https://example.com/lead-six-padded',
   'public_business_contact', 'new');

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values
  ('a1800000-0000-4000-8000-000000000021',
   'a1800000-0000-4000-8000-000000000001',
   'a1800000-0000-4000-8000-000000000011', 'queued'),
  ('a1800000-0000-4000-8000-000000000022',
   'a1800000-0000-4000-8000-000000000001',
   'a1800000-0000-4000-8000-000000000012', 'queued'),
  ('a1800000-0000-4000-8000-000000000023',
   'a1800000-0000-4000-8000-000000000001',
   'a1800000-0000-4000-8000-000000000013', 'queued'),
  ('a1800000-0000-4000-8000-000000000024',
   'a1800000-0000-4000-8000-000000000001',
   'a1800000-0000-4000-8000-000000000014', 'queued'),
  ('a1800000-0000-4000-8000-000000000025',
   'a1800000-0000-4000-8000-000000000001',
   'a1800000-0000-4000-8000-000000000015', 'queued'),
  ('a1800000-0000-4000-8000-000000000026',
   'a1800000-0000-4000-8000-000000000001',
   'a1800000-0000-4000-8000-000000000016', 'queued');

-- Seed a draft message used only by the UPDATE assertions below.
insert into public.outreach_messages (
  id, campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider,
  provider_message_id
) values (
  'a1800000-0000-4000-8000-000000000104',
  'a1800000-0000-4000-8000-000000000001',
  'a1800000-0000-4000-8000-000000000014',
  'a1800000-0000-4000-8000-000000000024',
  0, 'draft',
  'Hello from Mise',
  'Body text for padded provider message update base case.',
  '<p>Body html for padded provider message update base case.</p>',
  'Personalized for Lead Four Padded Provider Message Kitchen',
  'deterministic_fallback',
  null
);

select has_function(
  'private',
  'enforce_outreach_message_provider_message_padded_identity_key_evidence',
  'padded outreach message provider_message_id identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      id, campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id
    ) values (
      'a1800000-0000-4000-8000-000000000101',
      'a1800000-0000-4000-8000-000000000001',
      'a1800000-0000-4000-8000-000000000011',
      'a1800000-0000-4000-8000-000000000021',
      0, 'draft',
      'Hello from Mise',
      'Body text for padded provider message reject case.',
      '<p>Body html for padded provider message reject case.</p>',
      'Personalized for Lead One Padded Provider Message Kitchen',
      'deterministic_fallback',
      '  re_padded_provider_message_1  '
    )
  $sql$),
  'Outreach message provider message id must be unpadded',
  'direct insert rejects padded provider_message_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      id, campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id
    ) values (
      'a1800000-0000-4000-8000-000000000102',
      'a1800000-0000-4000-8000-000000000001',
      'a1800000-0000-4000-8000-000000000012',
      'a1800000-0000-4000-8000-000000000022',
      0, 'draft',
      'Hello from Mise',
      'Body text for tab/newline padded provider message reject case.',
      '<p>Body html for tab/newline padded provider message reject case.</p>',
      'Personalized for Lead Two Padded Provider Message Kitchen',
      'deterministic_fallback',
      E'\tre_padded_provider_message_2\n'
    )
  $sql$),
  'Outreach message provider message id must be unpadded',
  'direct insert rejects tab/newline-padded provider_message_id'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      id, campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id
    ) values (
      'a1800000-0000-4000-8000-000000000103',
      'a1800000-0000-4000-8000-000000000001',
      'a1800000-0000-4000-8000-000000000013',
      'a1800000-0000-4000-8000-000000000023',
      0, 'draft',
      'Hello from Mise',
      'Body text for trimmed provider message accept case.',
      '<p>Body html for trimmed provider message accept case.</p>',
      'Personalized for Lead Three Padded Provider Message Kitchen',
      'deterministic_fallback',
      're_trimmed_provider_message_3'
    )
  $sql$),
  null,
  'direct insert accepts trimmed provider_message_id'
);

select is(
  (select provider_message_id from public.outreach_messages
    where id = 'a1800000-0000-4000-8000-000000000103'),
  're_trimmed_provider_message_3',
  'trimmed provider_message_id is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      id, campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id
    ) values (
      'a1800000-0000-4000-8000-000000000105',
      'a1800000-0000-4000-8000-000000000001',
      'a1800000-0000-4000-8000-000000000015',
      'a1800000-0000-4000-8000-000000000025',
      0, 'draft',
      'Hello from Mise',
      'Body text for null provider message accept case.',
      '<p>Body html for null provider message accept case.</p>',
      'Personalized for Lead Five Padded Provider Message Kitchen',
      'deterministic_fallback',
      null
    )
  $sql$),
  null,
  'direct insert accepts null provider_message_id on draft'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      id, campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id
    ) values (
      'a1800000-0000-4000-8000-000000000106',
      'a1800000-0000-4000-8000-000000000001',
      'a1800000-0000-4000-8000-000000000016',
      'a1800000-0000-4000-8000-000000000026',
      0, 'draft',
      'Hello from Mise',
      'Body text for padded twin provider message reject case.',
      '<p>Body html for padded twin provider message reject case.</p>',
      'Personalized for Lead Six Padded Provider Message Kitchen',
      'deterministic_fallback',
      '  re_trimmed_provider_message_3  '
    )
  $sql$),
  'Outreach message provider message id must be unpadded',
  'padded twin of an existing trimmed provider_message_id is rejected by shape'
);

select is(
  (select count(*)::integer from public.outreach_messages
    where btrim(coalesce(provider_message_id, '')) = 're_trimmed_provider_message_3'),
  1,
  'only the trimmed provider_message_id exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      id, campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      provider_message_id
    ) values (
      'a1800000-0000-4000-8000-000000000107',
      'a1800000-0000-4000-8000-000000000001',
      'a1800000-0000-4000-8000-000000000011',
      'a1800000-0000-4000-8000-000000000021',
      1, 'draft',
      'Hello from Mise follow-up',
      'Body text for whitespace-only provider message reject case.',
      '<p>Body html for whitespace-only provider message reject case.</p>',
      'Personalized for Lead One Padded Provider Message Kitchen follow-up',
      'deterministic_fallback',
      '   '
    )
  $sql$),
  'Outreach message provider message id must be unpadded',
  'direct insert rejects whitespace-only provider_message_id'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set provider_message_id = '  re_update_padded_provider_message  '
    where id = 'a1800000-0000-4000-8000-000000000104'
  $sql$),
  'Outreach message provider message id must be unpadded',
  'direct update rejects padded provider_message_id'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set provider_message_id = 're_update_trimmed_provider_message_4'
    where id = 'a1800000-0000-4000-8000-000000000104'
  $sql$),
  null,
  'direct update accepts trimmed provider_message_id'
);

select * from finish();
rollback;
