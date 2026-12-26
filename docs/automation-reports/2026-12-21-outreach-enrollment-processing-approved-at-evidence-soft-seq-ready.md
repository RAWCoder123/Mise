# Soft-seq ready: outreach enrollment processing approved_at evidence

Date: 2026-12-21 12:00Z  
Baseline tip: **#1788** `cursor/mise-outreach-enrollment-completed-last-sent-at-evidence-soft-seq-ready` @ `ef003719`  
Branch: `cursor/mise-outreach-enrollment-processing-approved-at-evidence-soft-seq-ready`  
Alone-OK superseded: **#1671** (`cursor/mise-outreach-enrollment-processing-approved-at-evidence-ready`)  
Draft tip superseded: **#1340**

## Gap

`public.outreach_enrollments.approved_at` is nullable for queued /
awaiting_review / replied / suppressed enrollments. Soft constraints do not
require `approved_at` when `status` is `processing`. Tip #1786 / alone-OK
#1668 close null `approved_at` on ready / contacted / completed INSERT only;
tips #1672 / #1673 close null claim evidence on processing INSERT only.
Hosted claim selection already requires `enrollment.approved_at is not null`
before UPDATE into processing, but service_role can still mint a processing
enrollment with `approved_at` null — an in-flight claim that audit analysis
cannot place back onto an approved lead.

## Soft-seq recon

Cherry-picked `b230f632` onto tip `#1788` with clean auto-merge.
Migration renamed forward from `20261210030000` →
`20261210340000_outreach_enrollment_processing_approved_at_evidence.sql` so it
sorts after tip `20261210330000_outreach_enrollment_completed_last_sent_at_evidence.sql`.

Soft contested fixtures:

- processing null-reject / success / explicit-null fixtures stamp
  `claimed_at` / `claimed_from_status` so #1672 / #1673 do not shadow this
  tip's exact error;
- sibling ready fixture stamps `approved_at` for tip #1786 / alone-OK #1668
  coexistence;
- leave awaiting_review alone (precedes lead approval);
- leave replied / interested / not_interested alone (webhook path);
- leave queued alone;
- tip stacks through #1788 already include enrollment approved_at and
  contacted/completed last_sent_at.

## Changes

- Domain helper `validateOutreachEnrollmentProcessingApprovedAtEvidence`
  (`missing_approved_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-approval CHECK — leaves queued / reply / suppression rows
  and claim UPDATEs alone)
- pgTAP plan=9 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachEnrollmentProcessingApprovedAtEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **41**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1138 total / 1131 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK ready **#1671**
- Draft **#1340**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1788** → **this PR**.

## Out of scope

- sibling enrollment tips (#1672 processing claimed_at / #1673
  claimed_from_status / #1675 attention approved_at / #1674 claim pairing) —
  soft-seq next after this tip
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- Re-inventing tip stack through #1788 / #1787 / #1690–#1695 (already on tip)

Deploy the additive migration before hosted use.
