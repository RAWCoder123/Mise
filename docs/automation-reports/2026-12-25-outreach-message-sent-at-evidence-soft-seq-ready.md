# Soft-seq ready: outreach message sent/delivered sent_at evidence

Date: 2026-12-25 10:00Z  
Baseline tip: **#1808** `cursor/mise-outreach-message-last-event-at-evidence-soft-seq-ready` @ `fe1d69cd`  
Branch: `cursor/mise-outreach-message-sent-at-evidence-soft-seq-ready`  
Alone-OK / main tip superseded: **#1663** (draft **#1328**)

## Gap

`public.outreach_messages.sent_at` is nullable so draft / approved / sending /
failed / send_unknown rows can omit send time until a later send UPDATE stamps
it. Soft table constraints only require `approved_at` when `status = 'approved'`.
Tip stacks through #1808 close sibling evidence fields (`provider_message_id`
on sent/delivered, bounce/complaint `sent_at`, webhook-terminal
`last_event_at`, failure / suppression `last_error`) but leave plain
sent/delivered inserts without `sent_at` unconstrained. Hosted send
transitions stamp `sent_at` on UPDATE into `sent`, but direct / service_role
inserts can still mint sent or delivered with null `sent_at`. Authenticated
client DML is already revoked; service_role retains INSERT.

## Soft-seq recon

Cherry-picked `b45bc456` onto tip `#1808` with clean auto-merge. Migration
renamed forward from `20261209190000` →
`20261210540000_outreach_message_sent_at_evidence.sql`
so it sorts after tip
`20261210530000_outreach_message_last_event_at_evidence.sql`.

Soft contested fixtures:

- Sent fail fixtures stamp `provider_message_id` and `approved_at` so tip
  `#1775` and alone-OK `#1665` do not shadow the exact sent_at error.
- Delivered fail fixtures stamp `provider_message_id`, `approved_at`, and
  `last_event_at` so tip `#1775` / `#1808` and alone-OK `#1665` do not
  shadow the exact sent_at error.
- Sent / delivered success fixtures already stamp `provider_message_id`,
  `approved_at`, and (for delivered) `last_event_at`.
- Failed leave-alone stamps `last_error` / `last_event_at` for tip `#1806` /
  `#1808`.
- Tip sibling leave-alone fixtures already stamp `sent_at` for `#1663`
  coexistence — no dual leave-alone fixture flip.
- Campaign fixtures stay `draft` so tip activated_at tips do not fire.
  Message fixtures use `deterministic_fallback` so tip openai model tip
  does not fire.
- Leave bounced / complained / suppressed / cancelled / send_unknown alone.

## Changes

- Domain helper `validateOutreachMessageSentAtEvidence` (`missing_sent_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-timestamp CHECK — leaves draft/failure rows and mark-sent
  UPDATEs alone)
- Exception message: `Outreach message send time is required`
- pgTAP plan=9 from assertion call sites
- TS static test migration path updated to the renamed soft-seq timestamp

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachMessageSentAtEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **34**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1220 total / 1213 pass / 0 fail / 7 cancelled
  (inherited `recalculationCycles.test.ts` timeout-harness cancellations;
  unrelated to this tip; same pattern as prior soft-seq tips)
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK / main tip **#1663**
- Draft tip **#1328**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1808** → **this PR**.

## Out of scope

- Contested receive (#670 / #1108–#1109)
- Leave-alone approval pairing (#1365 / #1366)
- Campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- Alone-OK approved_at on sent/delivered **#1665** / draft **#1337** (next
  soft-seq candidate after this tip)
- Tip stack through #1808 / #1807 / #1806 / #1805 / #1804 / #1803 / #1802 /
  #1798 / #1783 / #1777 / #1776 / #1775 / #1774 / #1773 / #1690–#1695
  (already on tip)
