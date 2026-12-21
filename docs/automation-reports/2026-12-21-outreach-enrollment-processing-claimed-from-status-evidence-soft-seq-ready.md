# Soft-seq ready: outreach enrollment processing claimed_from_status evidence

Date: 2026-12-21 14:00Z  
Baseline tip: **#1790** `cursor/mise-outreach-enrollment-processing-claimed-at-evidence-soft-seq-ready` @ `429279ee`  
Branch: `cursor/mise-outreach-enrollment-processing-claimed-from-status-evidence-soft-seq-ready`  
Alone-OK superseded: **#1673** (`cursor/mise-outreach-enrollment-processing-claimed-from-status-evidence-ready`)  
Draft tip superseded: **#1336**

## Gap

`public.outreach_enrollments.claimed_from_status` is nullable for queued /
awaiting_review / ready / contacted / replied / completed / suppressed /
attention_required enrollments. Soft constraints only validate the enum when
set; they do not require `claimed_from_status` when `status` is `processing`.
Tip #1790 / alone-OK #1672 closes null `claimed_at` on processing INSERT only;
tip #1789 / alone-OK #1671 closes null `approved_at` on processing INSERT only;
tip #1787 / alone-OK #1669 and tip #1788 / alone-OK #1670 close null
`last_sent_at` on contacted/completed INSERT only; tip #1786 / alone-OK #1668
closes null `approved_at` on ready/contacted/completed INSERT only. Direct /
service_role inserts can mint processing with `claimed_from_status` null.
Hosted claim already stamps the prior status on UPDATE into processing.
Authenticated client DML is revoked; enrollment writers INSERT
queued/ready/awaiting_review then stamp claim source on UPDATE.

## Soft-seq recon

Cherry-picked `4bde8343` onto tip `#1790` with clean auto-merge.
Migration renamed forward from `20261210050000` →
`20261210360000_outreach_enrollment_processing_claimed_from_status_evidence.sql`
so it sorts after tip
`20261210350000_outreach_enrollment_processing_claimed_at_evidence.sql`.

Soft contested fixtures:

- processing null-reject / success / explicit-null fixtures stamp
  `claimed_at` and `approved_at` so tip #1790 / alone-OK #1672 and tip
  #1789 / alone-OK #1671 do not shadow this tip's exact error;
- sibling contacted fixture stamps `approved_at` and `last_sent_at` for tip
  #1786 / #1787 / alone-OK #1668 / #1669 coexistence;
- sibling ready fixture stamps `approved_at` for tip #1786 / alone-OK #1668
  coexistence;
- leave queued alone;
- tip stacks through #1790 already include enrollment approved_at,
  contacted/completed last_sent_at, processing approved_at, and processing
  claimed_at.

## Changes

- Domain helper `validateOutreachEnrollmentProcessingClaimedFromStatusEvidence`
  (`missing_claimed_from_status`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-source CHECK — leaves queued / ready / contacted /
  completed rows and claim UPDATEs alone)
- pgTAP plan=9 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachEnrollmentProcessingClaimedFromStatusEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **41**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1146 total / 1146 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK ready **#1673**
- Draft **#1336**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1790** → **this PR**.

## Out of scope

- sibling enrollment tips (#1675 attention approved_at / #1674 claim pairing)
  — soft-seq next after this tip
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- Re-inventing tip stack through #1790 / #1789 / #1690–#1695 (already on tip)

Deploy the additive migration before hosted use.
