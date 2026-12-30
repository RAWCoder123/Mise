# Soft-seq ready: outreach enrollment claimed_from_status time evidence

Date: 2026-12-21 15:00Z  
Baseline tip: **#1791** `cursor/mise-outreach-enrollment-processing-claimed-from-status-evidence-soft-seq-ready` @ `ecfe64bf`  
Branch: `cursor/mise-outreach-enrollment-claimed-from-status-time-evidence-soft-seq-ready`  
Alone-OK superseded: **#1674** (`cursor/mise-outreach-enrollment-claimed-from-status-time-evidence-ready`)  
Draft tip superseded: **#1364**

## Gap

`public.outreach_enrollments.claimed_at` is nullable because queued /
awaiting_review / ready / contacted / replied / completed / suppressed /
attention_required enrollments legitimately leave it null until a later claim
UPDATE stamps claim time. Soft constraints only validate the
`claimed_from_status` enum when set; they do not require `claimed_at` whenever
`claimed_from_status` is already stamped. Tip #1790 / alone-OK #1672 closes
null `claimed_at` on processing INSERT only; tip #1791 / alone-OK #1673 closes
null `claimed_from_status` on processing INSERT only; tip #1789 / alone-OK
#1671 closes null `approved_at` on processing INSERT only; tip #1786 /
alone-OK #1668 closes null `approved_at` on ready/contacted/completed INSERT
only; tip #1787 / alone-OK #1669 and tip #1788 / alone-OK #1670 close null
`last_sent_at` on contacted/completed INSERT only. Direct / service_role
inserts can still mint a non-null `claimed_from_status` with `claimed_at` null
on queued / ready / contacted / processing / or any other status. Hosted claim
already stamps both claim fields together on UPDATE into processing.
Authenticated client DML is revoked; enrollment writers INSERT
queued/ready/awaiting_review then stamp claim evidence on UPDATE.

## Soft-seq recon

Cherry-picked `67be7eb5` onto tip `#1791` with clean auto-merge.
Migration renamed forward from `20261210060000` →
`20261210370000_outreach_enrollment_claimed_from_status_time_evidence.sql`
so it sorts after tip
`20261210360000_outreach_enrollment_processing_claimed_from_status_evidence.sql`.

Soft contested fixtures:

- processing null-reject / success fixtures stamp `approved_at` so tip #1789 /
  alone-OK #1671 does not shadow this tip's exact error; both claim fields are
  stamped on success for tip #1790 / #1791 / alone-OK #1672/#1673 coexistence;
- overlapping processing+claimed_from_status+null-claimed_at reject raises the
  same exception message as tip #1790 / alone-OK #1672;
- soft contested with tip #1791 / alone-OK #1673: the Alone-OK
  processing-without-`claimed_from_status` escape cannot succeed under tip, so
  the tip-boundary escape observes contacted without claim source instead
  (stamping `approved_at` + `last_sent_at` for tip #1786 / #1787 /
  alone-OK #1668 / #1669);
- ready null-reject stamps `approved_at` for tip #1786 / alone-OK #1668;
- leave queued alone;
- tip stacks through #1791 already include enrollment approved_at,
  contacted/completed last_sent_at, processing approved_at, processing
  claimed_at, and processing claimed_from_status.

## Changes

- Domain helper `validateOutreachEnrollmentClaimedFromStatusTimeEvidence`
  (`missing_claimed_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  claimed_from_status-implies-time CHECK — leaves queued / ready / contacted /
  completed rows without claim source and claim UPDATEs alone)
- pgTAP plan=9 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachEnrollmentClaimedFromStatusTimeEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **42**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1150 total / 1143 pass / 0 fail / 7 cancelled (inherited `recalculationCycles` cancelledByParent)
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK ready **#1674**
- Draft **#1364**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1791** → **this PR**.

## Out of scope

- sibling enrollment tip #1675 attention approved_at — soft-seq next after this tip
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- companion claimed_at⇒source tip #1360 (not yet on tip)
