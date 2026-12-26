# Soft-seq ready: outreach message bounce/complaint/suppression last_error evidence

Date: 2026-12-25 08:00Z  
Baseline tip: **#1806** `cursor/mise-outreach-message-failure-evidence-soft-seq-ready` @ `e8fffae4`  
Branch: `cursor/mise-outreach-message-suppression-error-evidence-soft-seq-ready`  
Alone-OK / main tip superseded: **#1342** (`cursor/mise-outreach-message-suppression-error-evidence-main`)

## Gap

`public.outreach_messages.last_error` is nullable so draft / approved /
sending / sent / delivered / cancelled rows can omit provider-event reason
text. Soft table constraints only require `approved_at` when
`status = 'approved'`. Tip #1806 / #1661 closes null / blank `last_error` on
failed / send_unknown INSERT only. Hosted outreach-webhook stamps `last_error`
on UPDATE into bounced / complained / suppressed, but direct / service_role
inserts can still mint those statuses with null or blank `last_error`.
Authenticated client DML is already revoked; service_role retains INSERT.

## Soft-seq recon

Cherry-picked `bd9859b5` onto tip `#1806` with clean auto-merge. Migration
renamed forward from `20261128330000` →
`20261210520000_outreach_message_suppression_error_evidence.sql`
so it sorts after tip
`20261210510000_outreach_message_failure_evidence.sql`.

Soft contested fixtures:

- Bounce / complaint fail and success fixtures stamp `provider_message_id`,
  `sent_at`, `approved_at`, and `last_event_at` so tip `#1773` / `#1774`
  (and coexistence with `#1341` / ready `#1666`) do not shadow the exact
  suppression last_error error.
- Suppressed fail and success fixtures stamp `provider_message_id`,
  `sent_at`, `approved_at`, and `last_event_at` so tip `#1776` / `#1777`
  do not shadow the exact suppression last_error error.
- Tip sibling leave-alone fixtures for bounce / suppressed tips already stamp
  `last_error` for `#1342` coexistence — no dual leave-alone fixture flip.
- Delivered leave-alone and sent UPDATE bases stamp `provider_message_id` /
  `sent_at` / `approved_at` for tip `#1775`.
- Campaign fixtures stay `draft` so tip activated_at tips (`#1778` / `#1779`)
  do not fire. Message fixtures use `deterministic_fallback` so tip openai
  model tip (`#1782`) does not fire.
- Leave delivered / failed / send_unknown / cancelled alone (`#1806` /
  tip `#1783`).

## Changes

- Domain helper `validateOutreachMessageSuppressionErrorEvidence`
  (`missing_last_error`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-error CHECK — leaves draft/delivered/cancelled rows and
  webhook UPDATEs alone)
- Exception message: `Outreach message suppression evidence is required`
- pgTAP plan=11 from assertion call sites
- TS static test migration path updated to the renamed soft-seq timestamp

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachMessageSuppressionErrorEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **36**
- pgTAP plan from source: **11** (assertion call sites: **11**)
- `npm test` — 1212 total / 1205 pass / 0 fail / 7 cancelled
  (inherited `recalculationCycles.test.ts` timeout-harness cancellations;
  unrelated to this tip; same pattern as prior soft-seq tips)
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=11)

## Supersedes

- Alone-OK / main tip **#1342**

Do not also merge that once this soft-seq PR merges. Suggested merge order:
… → **#1806** → **this PR**.

## Out of scope

- Contested receive (#670 / #1108–#1109)
- Leave-alone approval pairing (#1365 / #1366)
- Campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- Tip stack through #1806 / #1805 / #1804 / #1803 / #1802 / #1798 / #1797 /
  #1783 / #1777 / #1776 / #1775 / #1774 / #1773 / #1690–#1695 (already on tip)
