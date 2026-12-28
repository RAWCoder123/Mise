# Soft-seq ready: outreach message openai model evidence

Date: 2026-12-21 05:00Z  
Baseline tip: **#1781** `cursor/mise-inventory-event-transport-reasons-soft-seq-ready` @ `5bd48f49`  
Branch: `cursor/mise-outreach-message-openai-model-evidence-soft-seq-ready`  
Alone-OK superseded: **#1679** (`cursor/mise-outreach-message-openai-model-evidence-ready`)  
Draft tip superseded: **#1359**

## Gap

`public.outreach_messages.model_name` is nullable because
`deterministic_fallback` drafts legitimately leave it null. Soft table
constraints do not require `model_name` when `generation_provider` claims
`openai`. The hosted outreach-agent writer stamps the configured OpenAI model
whenever provider is `openai`, but service_role can still mint
`generation_provider = 'openai'` with null or blank `model_name` — an OpenAI
attribution claim that audit analysis cannot place back onto a concrete model.

## Soft-seq recon

Cherry-picked `5b86ca67` onto tip `#1781` with clean auto-merge (zero tip file
overlap with inventory transport reasons, purchase-unit operator qty, and
outreach campaign/message evidence surfaces already on tip). Migration renamed
forward from `20261210110000` →
`20261210270000_outreach_message_openai_model_evidence.sql` so it sorts after
tip `20261210260000_outreach_campaign_paused_activated_at_evidence.sql`.

Tip message leave-alone fixtures already use `deterministic_fallback`, so this
INSERT-only openai tip cannot shadow tip exact errors. Sent leave-alone in this
tip already stamps `provider_message_id`, `sent_at`, and `approved_at` for tip
stacks through #1775/#1776/#1777. Campaign fixtures stay `draft`, so tip
activated_at tips (#1778/#1779) do not fire.

## Changes

- Domain helper `validateOutreachMessageOpenaiModelEvidence`
  (`missing_model_name`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  provider-implies-model CHECK — leaves deterministic_fallback null model_name
  and model_name UPDATEs alone)
- pgTAP plan=8 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachMessageOpenaiModelEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **32**
- pgTAP plan from source: **8** (assertion call sites: **8**)
- `npm test` — 1110 total / 1103 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=8)

## Supersedes

- Alone-OK ready **#1679**
- Draft **#1359**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1781** → **this PR**.

## Out of scope

- cancelled without `last_error` (#1357 / #1678)
- outreach lead verified/approved (#1677 / #1676)
- enrollment evidence tips (#1668–#1675)
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- Re-inventing tip stack through #1781 / #1690–#1695 (already on tip)

Deploy the additive migration before hosted use.
