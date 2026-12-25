# Soft-seq ready: outreach enrollment processing claimed_at evidence

Date: 2026-12-21 13:00Z  
Baseline tip: **#1789** `cursor/mise-outreach-enrollment-processing-approved-at-evidence-soft-seq-ready` @ `4d496893`  
Branch: `cursor/mise-outreach-enrollment-processing-claimed-at-evidence-soft-seq-ready`  
Alone-OK superseded: **#1672** (`cursor/mise-outreach-enrollment-processing-claimed-at-evidence-ready`)  
Draft tip superseded: **#1335**

## Gap

`public.outreach_enrollments.claimed_at` is nullable for queued /
awaiting_review / ready / contacted / replied / suppressed enrollments. Soft
constraints do not require `claimed_at` when `status` is `processing`. Tip
#1787 / alone-OK #1669 and tip #1788 / alone-OK #1670 close null
`last_sent_at` on contacted/completed INSERT only; tip #1786 / alone-OK
#1668 close null `approved_at` on ready/contacted/completed INSERT only; tip
#1789 / alone-OK #1671 close null `approved_at` on processing INSERT only;
tip #1673 closes null `claimed_from_status` on processing INSERT only. Direct
/ service_role inserts can mint processing with `claimed_at` null. Hosted
claim already stamps `claimed_at` on UPDATE into processing. Authenticated
client DML is revoked; enrollment writers INSERT queued/ready/awaiting_review
then stamp claim time on UPDATE.

## Soft-seq recon

Cherry-picked `43e73ff0` onto tip `#1789` with clean auto-merge.
Migration renamed forward from `20261210040000` →
`20261210350000_outreach_enrollment_processing_claimed_at_evidence.sql` so it
sorts after tip `20261210340000_outreach_enrollment_processing_approved_at_evidence.sql`.

Soft contested fixtures:

- processing null-reject / success / explicit-null fixtures stamp
  `approved_at` so tip #1789 / alone-OK #1671 do not shadow this tip's exact
  error;
- those same fixtures stamp `claimed_from_status` so #1673 does not shadow
  this tip's exact error;
- sibling contacted fixture stamps `approved_at` and `last_sent_at` for tip
  #1786 / #1787 / alone-OK #1668 / #1669 coexistence;
- sibling ready fixture stamps `approved_at` for tip #1786 / alone-OK #1668
  coexistence;
- leave queued alone;
- tip stacks through #1789 already include enrollment approved_at,
  contacted/completed last_sent_at, and processing approved_at.

## Changes

- Domain helper `validateOutreachEnrollmentProcessingClaimedAtEvidence`
  (`missing_claimed_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-timestamp CHECK — leaves queued / ready / contacted /
  completed rows and claim UPDATEs alone)
- pgTAP plan=9 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachEnrollmentProcessingClaimedAtEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **40**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1142 total / 1135 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK ready **#1672**
- Draft **#1335**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1789** → **this PR**.

## Out of scope

- sibling enrollment tips (#1673 claimed_from_status / #1675 attention
  approved_at / #1674 claim pairing) — soft-seq next after this tip
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- Re-inventing tip stack through #1789 / #1788 / #1690–#1695 (already on tip)

Deploy the additive migration before hosted use.
