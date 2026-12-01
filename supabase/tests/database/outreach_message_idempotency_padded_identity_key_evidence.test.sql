create extension if not exists pgtap with schema extensions;

begin;

-- Plan derived by counting assertion call sites in this file:
--   grep -cE '^select (is|isnt|ok|matches|has_function)\(' outreach_message_idempotency_padded_identity_key_evidence.test.sql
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
  'a1900000-0000-4000-8000-000000000001',
  'Outreach Padded Idempotency Campaign',
  'Mise Ops',
  'ops-padded-idempotency@mise.test',
  'ops-padded-idempotency@mise.test',
  '100 Kitchen Lane, Austin, TX 78701',
  'Independent restaurants that need inventory ops',
  'Calm operating intelligence for independent restaurants',
  'draft'
);

insert into public.outreach_leads (
  id, business_name, email, source_url, contact_basis, status
) values
  ('a1900000-0000-4000-8000-000000000011', 'Lead One Padded Idempotency Kitchen',
   'lead-one-padded-idempotency@mise.test', 'https://example.com/lead-one-padded-idem',
   'public_business_contact', 'new'),
  ('a1900000-0000-4000-8000-000000000012', 'Lead Two Padded Idempotency Kitchen',
   'lead-two-padded-idempotency@mise.test', 'https://example.com/lead-two-padded-idem',
   'public_business_contact', 'new'),
  ('a1900000-0000-4000-8000-000000000013', 'Lead Three Padded Idempotency Kitchen',
   'lead-three-padded-idempotency@mise.test', 'https://example.com/lead-three-padded-idem',
   'public_business_contact', 'new'),
  ('a1900000-0000-4000-8000-000000000014', 'Lead Four Padded Idempotency Kitchen',
   'lead-four-padded-idempotency@mise.test', 'https://example.com/lead-four-padded-idem',
   'public_business_contact', 'new'),
  ('a1900000-0000-4000-8000-000000000015', 'Lead Five Padded Idempotency Kitchen',
   'lead-five-padded-idempotency@mise.test', 'https://example.com/lead-five-padded-idem',
   'public_business_contact', 'new'),
  ('a1900000-0000-4000-8000-000000000016', 'Lead Six Padded Idempotency Kitchen',
   'lead-six-padded-idempotency@mise.test', 'https://example.com/lead-six-padded-idem',
   'public_business_contact', 'new');

insert into public.outreach_enrollments (
  id, campaign_id, lead_id, status
) values
  ('a1900000-0000-4000-8000-000000000021',
   'a1900000-0000-4000-8000-000000000001',
   'a1900000-0000-4000-8000-000000000011', 'queued'),
  ('a1900000-0000-4000-8000-000000000022',
   'a1900000-0000-4000-8000-000000000001',
   'a1900000-0000-4000-8000-000000000012', 'queued'),
  ('a1900000-0000-4000-8000-000000000023',
   'a1900000-0000-4000-8000-000000000001',
   'a1900000-0000-4000-8000-000000000013', 'queued'),
  ('a1900000-0000-4000-8000-000000000024',
   'a1900000-0000-4000-8000-000000000001',
   'a1900000-0000-4000-8000-000000000014', 'queued'),
  ('a1900000-0000-4000-8000-000000000025',
   'a1900000-0000-4000-8000-000000000001',
   'a1900000-0000-4000-8000-000000000015', 'queued'),
  ('a1900000-0000-4000-8000-000000000026',
   'a1900000-0000-4000-8000-000000000001',
   'a1900000-0000-4000-8000-000000000016', 'queued');

-- Seed a draft message used only by the UPDATE assertions below.
insert into public.outreach_messages (
  id, campaign_id, lead_id, enrollment_id, sequence_number, status,
  subject, body_text, body_html, personalization_note, generation_provider,
  idempotency_key
) values (
  'a1900000-0000-4000-8000-000000000104',
  'a1900000-0000-4000-8000-000000000001',
  'a1900000-0000-4000-8000-000000000014',
  'a1900000-0000-4000-8000-000000000024',
  0, 'draft',
  'Hello from Mise',
  'Body text for padded idempotency update base case.',
  '<p>Body html for padded idempotency update base case.</p>',
  'Personalized for Lead Four Padded Idempotency Kitchen',
  'deterministic_fallback',
  'outreach_update_base_idempotency_key04'
);

select has_function(
  'private',
  'enforce_outreach_message_idempotency_padded_identity_key_evidence',
  'padded outreach message idempotency_key identity key evidence guard exists'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      id, campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      idempotency_key
    ) values (
      'a1900000-0000-4000-8000-000000000101',
      'a1900000-0000-4000-8000-000000000001',
      'a1900000-0000-4000-8000-000000000011',
      'a1900000-0000-4000-8000-000000000021',
      0, 'draft',
      'Hello from Mise',
      'Body text for padded idempotency reject case.',
      '<p>Body html for padded idempotency reject case.</p>',
      'Personalized for Lead One Padded Idempotency Kitchen',
      'deterministic_fallback',
      '  outreach_padded_idempotency_key_1  '
    )
  $sql$),
  'Outreach message idempotency key must be unpadded',
  'direct insert rejects padded idempotency_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      id, campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      idempotency_key
    ) values (
      'a1900000-0000-4000-8000-000000000102',
      'a1900000-0000-4000-8000-000000000001',
      'a1900000-0000-4000-8000-000000000012',
      'a1900000-0000-4000-8000-000000000022',
      0, 'draft',
      'Hello from Mise',
      'Body text for tab/newline padded idempotency reject case.',
      '<p>Body html for tab/newline padded idempotency reject case.</p>',
      'Personalized for Lead Two Padded Idempotency Kitchen',
      'deterministic_fallback',
      E'\toutreach_padded_idempotency_key_2\n'
    )
  $sql$),
  'Outreach message idempotency key must be unpadded',
  'direct insert rejects tab/newline-padded idempotency_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      id, campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      idempotency_key
    ) values (
      'a1900000-0000-4000-8000-000000000103',
      'a1900000-0000-4000-8000-000000000001',
      'a1900000-0000-4000-8000-000000000013',
      'a1900000-0000-4000-8000-000000000023',
      0, 'draft',
      'Hello from Mise',
      'Body text for trimmed idempotency accept case.',
      '<p>Body html for trimmed idempotency accept case.</p>',
      'Personalized for Lead Three Padded Idempotency Kitchen',
      'deterministic_fallback',
      'outreach_trimmed_idempotency_key_3'
    )
  $sql$),
  null,
  'direct insert accepts trimmed idempotency_key'
);

select is(
  (select idempotency_key from public.outreach_messages
    where id = 'a1900000-0000-4000-8000-000000000103'),
  'outreach_trimmed_idempotency_key_3',
  'trimmed idempotency_key is stored unchanged'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      id, campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider
    ) values (
      'a1900000-0000-4000-8000-000000000105',
      'a1900000-0000-4000-8000-000000000001',
      'a1900000-0000-4000-8000-000000000015',
      'a1900000-0000-4000-8000-000000000025',
      0, 'draft',
      'Hello from Mise',
      'Body text for default-minted idempotency accept case.',
      '<p>Body html for default-minted idempotency accept case.</p>',
      'Personalized for Lead Five Padded Idempotency Kitchen',
      'deterministic_fallback'
    )
  $sql$),
  null,
  'direct insert accepts default-minted idempotency_key'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      id, campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      idempotency_key
    ) values (
      'a1900000-0000-4000-8000-000000000106',
      'a1900000-0000-4000-8000-000000000001',
      'a1900000-0000-4000-8000-000000000016',
      'a1900000-0000-4000-8000-000000000026',
      0, 'draft',
      'Hello from Mise',
      'Body text for padded twin idempotency reject case.',
      '<p>Body html for padded twin idempotency reject case.</p>',
      'Personalized for Lead Six Padded Idempotency Kitchen',
      'deterministic_fallback',
      '  outreach_trimmed_idempotency_key_3  '
    )
  $sql$),
  'Outreach message idempotency key must be unpadded',
  'padded twin of an existing trimmed idempotency_key is rejected by shape'
);

select is(
  (select count(*)::integer from public.outreach_messages
    where btrim(idempotency_key) = 'outreach_trimmed_idempotency_key_3'),
  1,
  'only the trimmed idempotency_key exists after padded twin is rejected'
);

select is(
  pg_temp.error_of($sql$
    insert into public.outreach_messages (
      id, campaign_id, lead_id, enrollment_id, sequence_number, status,
      subject, body_text, body_html, personalization_note, generation_provider,
      idempotency_key
    ) values (
      'a1900000-0000-4000-8000-000000000107',
      'a1900000-0000-4000-8000-000000000001',
      'a1900000-0000-4000-8000-000000000011',
      'a1900000-0000-4000-8000-000000000021',
      1, 'draft',
      'Hello from Mise follow-up',
      'Body text for whitespace-only idempotency reject case.',
      '<p>Body html for whitespace-only idempotency reject case.</p>',
      'Personalized for Lead One Padded Idempotency Kitchen follow-up',
      'deterministic_fallback',
      '   '
    )
  $sql$),
  'Outreach message idempotency key must be unpadded',
  'direct insert rejects whitespace-only idempotency_key'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set idempotency_key = '  outreach_update_padded_idempotency_key  '
    where id = 'a1900000-0000-4000-8000-000000000104'
  $sql$),
  'Outreach message idempotency key must be unpadded',
  'direct update rejects padded idempotency_key'
);

select is(
  pg_temp.error_of($sql$
    update public.outreach_messages
    set idempotency_key = 'outreach_update_trimmed_idempotency_key_4'
    where id = 'a1900000-0000-4000-8000-000000000104'
  $sql$),
  null,
  'direct update accepts trimmed idempotency_key'
);

select * from finish();
rollback;
