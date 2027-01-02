# Soft-seq ready: outreach enrollment completed last_sent_at evidence

Date: 2026-12-21 11:00Z  
Baseline tip: **#1787** `cursor/mise-outreach-enrollment-last-sent-at-evidence-soft-seq-ready` @ `886d184e`  
Branch: `cursor/mise-outreach-enrollment-completed-last-sent-at-evidence-soft-seq-ready`  
Alone-OK superseded: **#1670** (`cursor/mise-outreach-enrollment-completed-last-sent-at-evidence-ready`)  
Draft tip superseded: **#1334**

## Gap

`public.outreach_enrollments.last_sent_at` is nullable so queued / ready /
processing / suppressed / attention_required rows can omit send time. Soft
table constraints do not require `last_sent_at` when `status` is `completed`.
Tip #1787 / alone-OK #1669 close null `last_sent_at` on contacted INSERT only;
tip #1786 / alone-OK #1668 close null `approved_at` on ready/contacted/completed
INSERT only. Hosted send stamps `last_sent_at` on UPDATE into completed after
the final follow-up, but service_role can still mint a completed enrollment
with `last_sent_at` null — a send-pipeline claim that audit analysis cannot
place in send time.

## Soft-seq recon

Cherry-picked `748a7d13` onto tip `#1787` with clean auto-merge.
Migration renamed forward from `20261210020000` →
`20261210330000_outreach_enrollment_completed_last_sent_at_evidence.sql` so it
sorts after tip `20261210320000_outreach_enrollment_last_sent_at_evidence.sql`.

Soft contested fixtures:

- completed null-reject / success / explicit-null fixtures stamp `approved_at`
  so tip #1786 / alone-OK #1668 do not shadow this tip's exact error;
- sibling ready fixture stamps `approved_at` for tip #1786 coexistence;
- sibling contacted fixture stamps `approved_at` and `last_sent_at` for tip
  #1786 / #1787 coexistence (contacted-without-last_sent_at is tip #1787's
  boundary);
- leave queued alone;
- tip stacks through #1787 already include enrollment approved_at and
  contacted last_sent_at.

## Changes

- Domain helper `validateOutreachEnrollmentCompletedLastSentAtEvidence`
  (`missing_last_sent_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-timestamp CHECK — leaves queued/ready/contacted rows and
  send UPDATEs alone)
- pgTAP plan=9 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachEnrollmentCompletedLastSentAtEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **36**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1134 total / 1127 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK ready **#1670**
- Draft **#1334**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1787** → **this PR**.

## Out of scope

- sibling enrollment tips (#1671–#1675, #1673/#1674 claim pairing) — soft-seq
  next after this tip
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- Re-inventing tip stack through #1787 / #1786 / #1690–#1695 (already on tip)

Deploy the additive migration before hosted use.
