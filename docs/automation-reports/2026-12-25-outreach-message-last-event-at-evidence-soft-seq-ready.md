# Soft-seq ready: outreach message webhook-terminal last_event_at evidence

Date: 2026-12-25 09:00Z  
Baseline tip: **#1807** `cursor/mise-outreach-message-suppression-error-evidence-soft-seq-ready` @ `e162f5a1`  
Branch: `cursor/mise-outreach-message-last-event-at-evidence-soft-seq-ready`  
Alone-OK / main tip superseded: **#1666** (draft **#1341**)

## Gap

`public.outreach_messages.last_event_at` is nullable so draft / approved /
sending / sent / send_unknown / cancelled rows can omit provider-event time.
Soft table constraints only require `approved_at` when `status = 'approved'`.
Tip stacks through #1807 close sibling evidence fields (`last_error`,
`provider_message_id`, bounce/complaint `sent_at`, suppressed `approved_at`)
but leave webhook-terminal inserts without `last_event_at` unconstrained.
Hosted outreach-webhook stamps `last_event_at` on UPDATE into delivered /
bounced / complained / failed / suppressed, but direct / service_role inserts
can still mint those statuses with null `last_event_at`. Authenticated client
DML is already revoked; service_role retains INSERT.

## Soft-seq recon

Cherry-picked `6df2c0a0` onto tip `#1807` with clean auto-merge. Migration
renamed forward from `20261209220000` →
`20261210530000_outreach_message_last_event_at_evidence.sql`
so it sorts after tip
`20261210520000_outreach_message_suppression_error_evidence.sql`.

Soft contested fixtures:

- Delivered fail and success fixtures stamp `provider_message_id`, `sent_at`,
  and `approved_at` so tip `#1775` and alone-OK `#1663` / `#1665` do not
  shadow the exact last_event_at error.
- Bounce / complaint fail and success fixtures stamp `provider_message_id`,
  `sent_at`, and `last_error` so tip `#1773` / `#1774` / `#1807` do not
  shadow the exact last_event_at error.
- Suppressed fail fixtures stamp `provider_message_id`, `approved_at`, and
  `last_error` so tip `#1776` / `#1777` / `#1807` do not shadow the exact
  last_event_at error.
- Failed fail fixtures stamp `last_error` for tip `#1806` / ready `#1661`.
- Tip sibling leave-alone fixtures already stamp `last_event_at` for `#1666`
  coexistence — no dual leave-alone fixture flip.
- Campaign fixtures stay `draft` so tip activated_at tips do not fire.
  Message fixtures use `deterministic_fallback` so tip openai model tip
  does not fire.
- Leave sent / send_unknown / cancelled alone.

## Changes

- Domain helper `validateOutreachMessageLastEventAtEvidence`
  (`missing_last_event_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-timestamp CHECK — leaves draft/sent/cancelled rows and
  webhook UPDATEs alone)
- Exception message: `Outreach message provider event time is required`
- pgTAP plan=12 from assertion call sites
- TS static test migration path updated to the renamed soft-seq timestamp

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachMessageLastEventAtEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **39**
- pgTAP plan from source: **12** (assertion call sites: **12**)
- `npm test` — 1216 total / 1209 pass / 0 fail / 7 cancelled
  (inherited `recalculationCycles.test.ts` timeout-harness cancellations;
  unrelated to this tip; same pattern as prior soft-seq tips)
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=12)

## Supersedes

- Alone-OK / main tip **#1666**
- Draft tip **#1341**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1807** → **this PR**.

## Out of scope

- Contested receive (#670 / #1108–#1109)
- Leave-alone approval pairing (#1365 / #1366)
- Campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- Tip stack through #1807 / #1806 / #1805 / #1804 / #1803 / #1802 / #1798 /
  #1783 / #1777 / #1776 / #1775 / #1774 / #1773 / #1690–#1695 (already on tip)
  