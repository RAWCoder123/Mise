create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_message_openai_model_evidence.test.sql
-- No loops or conditional assertion paths. If pgTAP reports a different count,
-- that is a failure to investigate, not a number to edit.
select plan(8);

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
  'd0000000-0000-4000-8000-000000000001',
  'Outreach OpenAI Model Evidence Campaign',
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
  ('d0000000-0000-4000-8000-000000000011', 'Lead One Kitchen',
   'lead-one-openai-model@mise.test', 'https://example.com/lead-one',
   'public_business_contact', 'new'),
  ('d0000000-0000-4000-8000-000000000012', 'Lead Two Kitchen',
   'lead-two-openai-model@mise.test', 'https://example.com/lead-two',
   'public_business_contact', 'new'),
  ('d0000000-0000-4000-8000-000000000013', 'Lead Three Kitchen',
   'lead-three-openai-model@mise.test', 'https://example.com/lead-three',
   'public_business_contact', 'new'),
  ('d0000000-0000-4000-8000-000000000014', 'Lead Four Kitchen',
   'lead-four-openai-model@mise.test', 'https://example.com/lead-four',
   'public_business_contact', 'new'),
  ('d0000000-0000-4000-8000-000000000015', 'Lead Five Kitchen',
   'lead-five-openai-model@mise.test', 'https://example.com/lead-five',
   'public_business_contact', 'new'),
  ('d0000000-0000-4000-8000-000000000016', 'Lead Six Kitchen',
   'lead-six-openai-model@mise.test', 'https://example.com/lead-six',
   'public_business_contact', 'new');

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values
  ('d0000000-0000-4000-8000-000000000021',
   'd0000000-0000-4000-8000-000000000001',
   'd0000000-0000-4000-8000-000000000011', 'queued'),
  ('d0000000-0000-4000-8000-000000000022',
   'd0000000-0000-4000-8000-000000000001',
   'd0000000-0000-4000-8000-000000000012', 'queued'),
  ('d0000000-0000-4000-8000-000000000023',
   'd0000000-0000-4000-8000-000000000001',
   'd0000000-0000-4000-8000-000000000013', 'queued'),
  ('d0000000-0000-4000-8000-000000000024',
   'd0000000-0000-4000-8000-000000000001',
   'd0000000-0000-4000-8000-000000000014', 'queued'),
  ('d0000000-0000-4000-8000-000000000025',
   'd0000000-0000-4000-8000-000000000001',
   'd0000000-0000-4000-8000-000000000015', 'queued'),
  ('d0000000-0000-4000-8000-000000000026',
   'd0000000-0000-4000-8000-000000000001',
   'd0000000-0000-4000-8000-000000000016', 'queued');

select has_function(
  'private',
  'enforce_outreach_message_openai_model_evidence',
  'outreach message OpenAI model evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider
    ) values (
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000011',
      'd0000000-0000-4000-8000-000000000021',
      0, 'draft',
      'Hello from Mise',
      'Body text for openai model evidence null case.',
      '<p>Body html for openai model evidence null case.</p>',
      'Personalized for Lead One Kitchen',
      'openai'
    )
  $sql$),
  'Outreach message OpenAI model evidence is required',
  'direct outreach_messages insert cannot mint openai without model_name'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      model_name
    ) values (
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000012',
      'd0000000-0000-4000-8000-000000000022',
      0, 'draft',
      'Hello from Mise',
      'Body text for openai model evidence blank case.',
      '<p>Body html for openai model evidence blank case.</p>',
      'Personalized for Lead Two Kitchen',
      'openai',
      '   '
    )
  $sql$),
  'Outreach message OpenAI model evidence is required',
  'direct outreach_messages insert cannot mint openai with blank model_name'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      model_name
    ) values (
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000013',
      'd0000000-0000-4000-8000-000000000023',
      0, 'draft',
      'Hello from Mise',
      'Body text for openai model evidence stamped case.',
      '<p>Body html for openai model evidence stamped case.</p>',
      'Personalized for Lead Three Kitchen',
      'openai',
      'gpt-5.6'
    )
  $sql$),
  null,
  'direct outreach_messages insert with model_name remains allowed for openai'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider
    ) values (
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000014',
      'd0000000-0000-4000-8000-000000000024',
      0, 'draft',
      'Hello from Mise',
      'Body text for openai model evidence fallback case.',
      '<p>Body html for openai model evidence fallback case.</p>',
      'Personalized for Lead Four Kitchen',
      'deterministic_fallback'
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint deterministic_fallback without model_name'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      model_name, provider_message_id, sent_at, approved_at
    ) values (
      'd0000000-0000-4000-8000-000000000001',
      'd0000000-0000-4000-8000-000000000015',
      'd0000000-0000-4000-8000-000000000025',
      0, 'sent',
      'Hello from Mise',
      'Body text for openai model evidence sent fallback leave-alone.',
      '<p>Body html for openai model evidence sent fallback leave-alone.</p>',
      'Personalized for Lead Five Kitchen',
      'deterministic_fallback',
      null,
      'provider-message-openai-model-sent',
      now(),
      now()
    )
  $sql$),
  null,
  'direct outreach_messages insert can mint sent deterministic_fallback without model tip firing'
);

insert into public.outreach_messages (
  id, campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider,
  model_name
) values (
  'd0000000-0000-4000-8000-000000000031',
  'd0000000-0000-4000-8000-000000000001',
  'd0000000-0000-4000-8000-000000000016',
  'd0000000-0000-4000-8000-000000000026',
  0, 'draft',
  'Hello from Mise',
  'Body text for openai model evidence update escape.',
  '<p>Body html for openai model evidence update escape.</p>',
  'Personalized for Lead Six Kitchen',
  'openai',
  'gpt-5.6'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set model_name = null,
      updated_at = now()
    where id = 'd0000000-0000-4000-8000-000000000031'
      and status = 'draft'
  $sql$),
  null,
  'model_name UPDATE to null on openai remains allowed (INSERT-only tip)'
);

-- Second UPDATE escape: convert deterministic_fallback draft to openai without
-- stamping model_name. INSERT-only tip must not fire on UPDATE.
select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set generation_provider = 'openai',
      model_name = null,
      updated_at = now()
    where enrollment_id = 'd0000000-0000-4000-8000-000000000024'
      and status = 'draft'
  $sql$),
  null,
  'provider UPDATE to openai without model_name remains allowed (INSERT-only tip)'
);

select * from finish();
rollback;
