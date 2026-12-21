# Soft-seq ready: outreach message sent/delivered provider_message_id evidence

Date: 2026-12-20 22:00Z  
Baseline tip: **#1774** `cursor/mise-outreach-message-bounce-provider-id-evidence-soft-seq-ready` @ `e11a7b3c`  
Branch: `cursor/mise-outreach-message-provider-id-evidence-soft-seq-ready`  
Alone-OK superseded: **#1683** (`cursor/mise-outreach-message-provider-id-evidence-ready`)  
Draft tip superseded: **#1352**

## Gap

Soft constraints do not require `provider_message_id` when
`outreach_messages.status` is `sent` or `delivered`. Tip stacks through
#1774 close bounce/complaint provider identity and sent_at, plus ordered
purchase recommendation and purchase-line evidence tips. Tip #1354 / ready
#1681 closes null / blank `provider_message_id` on suppressed INSERT only.
Hosted send stamps `provider_message_id` together with `sent`; webhook
UPDATEs into `delivered` preserve that id. Direct INSERT can still mint
`sent` / `delivered` with null or blank `provider_message_id` — a terminal
send claim that was never accepted by the provider.

## Soft-seq recon

Cherry-picked `5ff3d3ec3fdebd6be752420aff9cced69ee299fe` onto tip `#1774`
with clean auto-merge (zero tip file overlap with bounce/complaint
provider_message_id, bounce/complaint sent_at, ordered purchase
recommendation, and purchase-line evidence surfaces). Migration renamed
forward from `20261210150000` →
`20261210220000_outreach_message_provider_id_evidence.sql` so it sorts
after tip
`20261210210000_outreach_message_bounce_provider_id_evidence.sql`. Fail
fixtures already stamp `sent_at`, `approved_at`, and (for delivered)
`last_event_at` so sibling sent/delivered evidence tips cannot shadow this
tip's exact error. Tip #1774 owns bounce/complaint provider identity; this
tip does not assert those statuses.

## Changes

- Domain helper `validateOutreachMessageProviderIdEvidence`
  (`missing_provider_message_id`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-provider-id CHECK — tip stays INSERT-only and leaves draft /
  failure / bounce / suppression / cancelled inserts and mark-sent UPDATEs
  alone)
- pgTAP plan=12 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachMessageProviderIdEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **41**
- pgTAP plan from source: **12** (assertion call sites: **12**)
- `npm test` — 1077 total / 1070 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=12)

## Supersedes

- Alone-OK ready **#1683**
- Draft **#1352**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1774** → **this PR**.

## Out of scope

- bounced/complained without `provider_message_id` (#1353 / #1682 / #1774)
- suppressed without `provider_message_id` (#1354 / #1681)
- cancelled/failed/send_unknown without `provider_message_id`
- sent/delivered `sent_at` (#1328/#1663), `approved_at` (#1337/#1665),
  delivered `last_event_at` (#1341/#1666)
- deterministic_fallback openai `model_name` (#1679)
- Re-inventing tip stack through #1774

Deploy the additive migration before hosted use.
