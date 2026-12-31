# Soft-seq ready: outreach message suppressed approved_at evidence

Date: 2026-12-21 00:00Z  
Baseline tip: **#1776** `cursor/mise-outreach-message-suppressed-provider-id-evidence-soft-seq-ready` @ `ba199d81`  
Branch: `cursor/mise-outreach-message-suppressed-approved-at-evidence-soft-seq-ready`  
Alone-OK superseded: **#1680** (`cursor/mise-outreach-message-suppressed-approved-at-evidence-ready`)  
Draft tip superseded: **#1356**

## Gap

Soft constraints only require `approved_at` when
`outreach_messages.status = 'approved'`. Tip stacks through #1776 close
suppressed / sent/delivered / bounce/complaint provider identity,
bounce/complaint sent_at, ordered purchase recommendation, and purchase-line
evidence tips. Tips #1341 / ready #1666 / #1342 / #1355 / ready #1776 close
`last_event_at` / `last_error` / `sent_at` / `provider_message_id` on
suppressed INSERT paths. Hosted approval stamps `approved_at` before send, and
webhook UPDATEs into `suppressed` preserve that approval time. Pre-send
unsubscribe / cancel paths set draft / approved messages to cancelled, not
suppressed. Direct INSERT can still mint `suppressed` with null `approved_at`.

## Soft-seq recon

Cherry-picked `aa2306d5b8fbe68c03f7ab67f684eb8a63239943` onto tip `#1776`
with clean auto-merge (zero tip file overlap with suppressed
provider_message_id, sent/delivered provider_message_id, bounce/complaint
provider_message_id, bounce/complaint sent_at, ordered purchase
recommendation, and purchase-line evidence surfaces). Migration renamed
forward from `20261210120000` →
`20261210240000_outreach_message_suppressed_approved_at_evidence.sql` so it
sorts after tip
`20261210230000_outreach_message_suppressed_provider_id_evidence.sql`. Fail
fixtures already stamp `sent_at`, `last_event_at`, non-blank `last_error`,
and non-empty `provider_message_id` so sibling suppressed evidence tips
cannot shadow this tip's exact error. Tip #1776 already stamps `approved_at`
on its suppressed success / fail fixtures, so stacking does not break tip
pgTAP leave-alone paths.

## Changes

- Domain helper `validateOutreachMessageSuppressedApprovedAtEvidence`
  (`missing_approved_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-approval CHECK — tip stays INSERT-only and leaves draft /
  bounced / complained / failed / send_unknown / cancelled inserts and
  webhook UPDATEs alone)
- pgTAP plan=12 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachMessageSuppressedApprovedAtEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **44**
- pgTAP plan from source: **12** (assertion call sites: **12**)
- `npm test` — 1085 total / 1078 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=12)

## Supersedes

- Alone-OK ready **#1680**
- Draft **#1356**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1776** → **this PR**.

## Out of scope

- suppressed without `provider_message_id` (#1354 / #1681 / #1776)
- sent/delivered without `provider_message_id` (#1352 / #1683 / #1775)
- bounced/complained without `provider_message_id` (#1353 / #1682 / #1774)
- suppressed `sent_at` (#1355), `last_event_at` (#1341 / #1666),
  `last_error` (#1342)
- bounced/complained without `approved_at` (#1351)
- cancelled/failed/send_unknown without `approved_at`
- outreach campaign `activated_at` (#1684 / #1685)
- deterministic_fallback openai `model_name` (#1679)
- Re-inventing tip stack through #1776

Deploy the additive migration before hosted use.
