# Ready cut: outreach message OpenAI model_name evidence INSERT tip

Date: 2026-12-10  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-outreach-message-openai-model-evidence-ready`  
Ready re-cut of draft **#1359**

## Gap

`public.outreach_messages.model_name` is nullable so
`deterministic_fallback` drafts can omit a model. Soft table constraints do
not require `model_name` when `generation_provider = 'openai'`. The hosted
outreach-agent stamps the configured OpenAI model whenever provider is
`openai`, but direct / service_role inserts can still mint `openai` with null
or blank `model_name`. Authenticated client DML is already revoked;
service_role retains INSERT.

## Change

- Domain helper `validateOutreachMessageOpenaiModelEvidence`
  (`missing_model_name`)
- Additive migration
  `20261210110000_outreach_message_openai_model_evidence.sql`
  (forward-dated past `20261210100000` cancelled last_error tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  provider-implies-model CHECK
- Does not rewrite outreach-agent writers
- Deterministic_fallback inserts and model_name UPDATEs remain allowed
- pgTAP plan=8 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1359** onto `origin/main` @ `78da7376`.
Alone-OK vs tip stacks through #1678. Soft contested merge:

- stamp `provider_message_id`, `sent_at`, and `approved_at` on the sent
  leave-alone fixture for coexistence with #1352 / #1328 / ready #1663 /
  #1337 / ready #1665.

Leave failed / send_unknown under #1326 / #1661. Leave bounced / complained /
suppressed under #1342. Leave cancelled last_error under #1357 / #1678. Leave
deterministic_fallback alone — that path intentionally stamps `model_name`
null. Hosted writers stamp the configured model on openai INSERT.

## Verification

- `npm run typecheck`
- focused suite (pgTAP plan=8 from assertion call sites)
- `npm test`
- `npm run design:static` / `security:static` / `security:backend`
- `npm run supabase:test` when Docker is available

## Close when merged

Close draft **#1359**.

Deploy the additive migration before hosted use.
