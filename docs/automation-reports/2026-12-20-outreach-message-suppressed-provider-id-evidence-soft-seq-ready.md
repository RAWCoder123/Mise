# Soft-seq ready: outreach message suppressed provider_message_id evidence

Date: 2026-12-20 23:00Z  
Baseline tip: **#1775** `cursor/mise-outreach-message-provider-id-evidence-soft-seq-ready` @ `1bdf6073`  
Branch: `cursor/mise-outreach-message-suppressed-provider-id-evidence-soft-seq-ready`  
Alone-OK superseded: **#1681** (`cursor/mise-outreach-message-suppressed-provider-id-evidence-ready`)  
Draft tip superseded: **#1354**

## Gap

Soft constraints do not require `provider_message_id` when
`outreach_messages.status = 'suppressed'`. Tip stacks through #1775 close
sent/delivered and bounce/complaint provider identity, bounce/complaint
sent_at, ordered purchase recommendation, and purchase-line evidence tips.
Tips #1341 / ready #1666 / #1342 / #1355 / ready #1680 close `last_event_at` /
`last_error` / `sent_at` / `approved_at` on suppressed INSERT paths. Hosted
send stamps `provider_message_id` with `sent`, and the outreach webhook finds
the row by that id before UPDATEing into `suppressed` for `email.suppressed`
→ `provider_suppression`. Direct INSERT can still mint `suppressed` with null
/ blank provider identity.

## Soft-seq recon

Cherry-picked `e1d402bf0d3370fbe6c9beef8229a0e8af5b4b58` onto tip `#1775`
with clean auto-merge (zero tip file overlap with sent/delivered
provider_message_id, bounce/complaint provider_message_id, bounce/complaint
sent_at, ordered purchase recommendation, and purchase-line evidence
surfaces). Migration renamed forward from `20261210130000` →
`20261210230000_outreach_message_suppressed_provider_id_evidence.sql` so it
sorts after tip
`20261210220000_outreach_message_provider_id_evidence.sql`. Fail fixtures
already stamp `sent_at`, `approved_at`, `last_event_at`, and non-blank
`last_error` so sibling suppressed evidence tips cannot shadow this tip's
exact error. Tip #1775 owns sent/delivered provider identity; tip #1774 owns
bounce/complaint provider identity; this tip does not assert those statuses.

## Changes

- Domain helper `validateOutreachMessageSuppressedProviderIdEvidence`
  (`missing_provider_message_id`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-provider-id CHECK — tip stays INSERT-only and leaves draft /
  bounced / complained / failed / send_unknown / cancelled inserts and
  webhook UPDATEs alone)
- pgTAP plan=12 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachMessageSuppressedProviderIdEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **43**
- pgTAP plan from source: **12** (assertion call sites: **12**)
- `npm test` — 1081 total / 1074 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=12)

## Supersedes

- Alone-OK ready **#1681**
- Draft **#1354**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1775** → **this PR**.

## Out of scope

- sent/delivered without `provider_message_id` (#1352 / #1683 / #1775)
- bounced/complained without `provider_message_id` (#1353 / #1682 / #1774)
- suppressed `sent_at` (#1355), `approved_at` (#1356 / #1680),
  `last_event_at` (#1341 / #1666), `last_error` (#1342)
- cancelled/failed/send_unknown without `provider_message_id`
- deterministic_fallback openai `model_name` (#1679)
- Re-inventing tip stack through #1775

Deploy the additive migration before hosted use.
