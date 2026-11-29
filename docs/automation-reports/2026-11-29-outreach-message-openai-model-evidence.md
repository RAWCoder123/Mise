# Outreach message OpenAI model_name evidence (2026-11-29)

## Gap

`public.outreach_messages.model_name` is nullable for
`deterministic_fallback` drafts. Soft constraints do not require `model_name`
when `generation_provider` is `openai`. Direct / service_role inserts can mint
`openai` with `model_name` null. Hosted outreach-agent stamps the configured
model for openai and null for deterministic_fallback. Authenticated client DML
is revoked.

## Change

- Domain: `validateOutreachMessageOpenaiModelEvidence` → `missing_model_name`
- Additive BEFORE INSERT tip only (no NOT NULL / provider-implies-model CHECK)
- pgTAP plan = 8 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1358, including outreach message cancelled
last_error (#1357) and enrollment attention approved_at (#1358). Soft contested
merge: none expected — sibling tips leave `generation_provider` / `model_name`
alone and do not INSERT successful openai rows without a model. Leave
deterministic_fallback alone — that path intentionally stamps `model_name`
null. Outreach-agent writer unaffected. model_name UPDATEs remain allowed.

## Verification

- `npm run typecheck` — passed
- focused openai model suite — 4/4 passed
- `npm test` — 680 passed / 0 fail / 7 cancelled (pre-existing recalculationCycles)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Docker unavailable for `npm run supabase:test`
