# Soft-seq ready: outreach message failed/send_unknown last_error evidence

Date: 2026-12-22 06:00Z  
Baseline tip: **#1805** `cursor/mise-gmail-connected-sender-evidence-soft-seq-ready` @ `83cf0dae`  
Branch: `cursor/mise-outreach-message-failure-evidence-soft-seq-ready`  
Alone-OK / main tip superseded: **#1661** (`cursor/mise-outreach-message-failure-evidence-ready`) / draft **#1326**

## Gap

`public.outreach_messages.last_error` is nullable so draft / approved /
sending / sent / delivered rows can omit failure text. Soft table constraints
only require `approved_at` when `status = 'approved'`. Hosted fail and
`send_unknown` transitions stamp a bounded reason on UPDATE, but direct /
service_role inserts can still mint `failed` or `send_unknown` messages with
null or blank `last_error`. Authenticated client DML is already revoked;
service_role retains INSERT.

## Soft-seq recon

Cherry-picked `9b9c4bd6` onto tip `#1805` with clean auto-merge. Migration
renamed forward from `20261209170000` →
`20261210510000_outreach_message_failure_evidence.sql`
so it sorts after tip
`20261210500000_gmail_connected_sender_evidence.sql`.

Soft contested fixtures:

- Failed success fixture already stamps `last_event_at` for coexistence with
  `#1341` / ready `#1666` (not yet on tip; harmless extra when absent).
- Sent success fixture already stamps `provider_message_id`, `sent_at`, and
  `approved_at` so tip `#1775` provider_message_id does not shadow this tip,
  and for coexistence with `#1328`/`#1663`/`#1337`/`#1665`.
- Tip `#1783` cancelled last_error leave-alone already expects failed /
  send_unknown under this tip's lineage — no dual leave-alone fixture flip.
- Campaign fixtures stay `draft` so tip activated_at tips (`#1778`/`#1779`)
  do not fire. Message fixtures use `deterministic_fallback` so tip openai
  model tip (`#1782`) does not fire.
- Leave bounced / complained / suppressed / cancelled alone (`#1342` /
  `#1357` / tip `#1783`).

## Changes

- Domain helper `validateOutreachMessageFailureEvidence` (`missing_last_error`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-error CHECK — leaves draft/sent rows and failure UPDATEs alone)
- Exception message: `Outreach message failure evidence is required`
- pgTAP plan=9 from assertion call sites
- TS static test migration path updated to the renamed soft-seq timestamp

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachMessageFailureEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **32**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1208 total / 1201 pass / 0 fail / 7 cancelled
  (inherited `recalculationCycles.test.ts` timeout-harness cancellations;
  unrelated to this tip; same pattern as prior soft-seq tips)
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK / main tip **#1661** (and draft **#1326**)

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1805** → **this PR**.

## Out of scope

- Contested receive (#670 / #1108–#1109)
- Leave-alone approval pairing (#1365 / #1366)
- Campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- Tip stack through #1805 / #1804 / #1803 / #1802 / #1798 / #1797 / #1796 /
  #1783 / #1775 / #1690–#1695 (already on tip)
