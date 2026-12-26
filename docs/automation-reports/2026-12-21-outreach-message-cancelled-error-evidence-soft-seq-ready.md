# Soft-seq ready: outreach message cancelled last_error evidence

Date: 2026-12-21 06:00Z  
Baseline tip: **#1782** `cursor/mise-outreach-message-openai-model-evidence-soft-seq-ready` @ `f18688aa`  
Branch: `cursor/mise-outreach-message-cancelled-error-evidence-soft-seq-ready`  
Alone-OK superseded: **#1678** (`cursor/mise-outreach-message-cancelled-error-evidence-ready`)  
Draft tip superseded: **#1357**

## Gap

`public.outreach_messages.last_error` is nullable so draft / approved /
sending / sent / delivered rows can omit failure text. Soft table constraints
only require `approved_at` when `status = 'approved'`. Tip stacks already close
null / blank `last_error` on failed / send_unknown and on bounced / complained /
suppressed INSERT. Hosted cancel transitions stamp a bounded reason on UPDATE,
but service_role can still mint `cancelled` messages with null or blank
`last_error` — a terminal stop claim that audit analysis cannot explain.

## Soft-seq recon

Cherry-picked `74fa09cc` onto tip `#1782` with clean auto-merge (zero tip file
overlap with openai model evidence and prior outreach/inventory soft-seq tips).
Migration renamed forward from `20261210100000` →
`20261210280000_outreach_message_cancelled_error_evidence.sql` so it sorts after
tip `20261210270000_outreach_message_openai_model_evidence.sql`.

Alone leave-alone fixtures already stamped tip coexistence evidence:

- sent leave-alone stamps `provider_message_id`, `sent_at`, and `approved_at`
  for tip stacks through #1775/#1776/#1777;
- failed leave-alone stamps `last_error` and `last_event_at` for tip failed /
  bounce evidence lineages;
- campaign fixtures stay `draft`, so tip activated_at tips (#1778/#1779) do not
  fire;
- message fixtures use `deterministic_fallback`, so tip openai model tip
  (#1782) does not fire.

## Changes

- Domain helper `validateOutreachMessageCancelledErrorEvidence`
  (`missing_last_error`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-error CHECK — leaves draft/sent/failed rows and cancellation
  UPDATEs alone)
- pgTAP plan=9 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachMessageCancelledErrorEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **33**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1114 total / 1114 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK ready **#1678**
- Draft **#1357**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1782** → **this PR**.

## Out of scope

- outreach lead verified/approved (#1677 / #1676)
- enrollment evidence tips (#1668–#1675)
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- Re-inventing tip stack through #1782 / #1781 / #1690–#1695 (already on tip)

Deploy the additive migration before hosted use.
