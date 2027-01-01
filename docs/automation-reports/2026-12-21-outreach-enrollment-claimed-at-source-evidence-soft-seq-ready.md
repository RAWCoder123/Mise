# Soft-seq ready: outreach enrollment claimed_at source evidence

Date: 2026-12-21 17:00Z  
Baseline tip: **#1793** `cursor/mise-outreach-enrollment-attention-approved-at-evidence-soft-seq-ready` @ `ff2091b9`  
Branch: `cursor/mise-outreach-enrollment-claimed-at-source-evidence-soft-seq-ready`  
Alone-OK / main tip superseded: **#1360** (`cursor/mise-outreach-enrollment-claimed-at-source-evidence-main`)

## Gap

`public.outreach_enrollments.claimed_from_status` is nullable until a claim
UPDATE stamps the prior queue status. Soft constraints do not require
`claimed_from_status` whenever `claimed_at` is already set. Tips #1335/#1336 /
#1672/#1673 / #1790/#1791 only gate the `status = 'processing'` INSERT path.
Direct / service_role inserts can still mint a non-null `claimed_at` with
`claimed_from_status` null on queued / ready / contacted / processing / or any
other status. Hosted claim transitions stamp both fields together on UPDATE.
Authenticated client DML is revoked; enrollment writers INSERT queued with both
claim fields null, then stamp evidence on the claim UPDATE.

## Soft-seq recon

Cherry-picked `db36c09d` onto tip `#1793` with clean auto-merge.
Migration renamed forward from `20261129170000` →
`20261210390000_outreach_enrollment_claimed_at_source_evidence.sql`
so it sorts after tip
`20261210380000_outreach_enrollment_attention_approved_at_evidence.sql`.

Soft contested fixtures:

- processing null-source reject stamps `approved_at` for tip #1789 /
  alone-OK #1671; overlapping processing+claimed_at+null-source reject shares
  tip #1791 / alone-OK #1673 exception message; tip #1790 / alone-OK #1672 does
  not fire (`claimed_at` is set);
- processing success stamps `approved_at` + both claim fields for tip #1789 /
  #1790 / #1791 / #1792 / alone-OK #1671 / #1672 / #1673 / #1674;
- Alone-OK processing-without-claimed_at escape replaced by contacted without
  claimed_at tip-boundary escape (stamps `approved_at` + `last_sent_at` for tip
  #1786 / #1787 / alone-OK #1668 / #1669);
- ready null-source reject stamps `approved_at` for tip #1786 / alone-OK #1668;
- leave queued alone;
- tip stacks through #1793 already include enrollment approved_at,
  contacted/completed last_sent_at, processing approved_at, processing
  claimed_at, processing claimed_from_status, claimed_from_status⇒time, and
  attention approved_at.

## Changes

- Domain helper `validateOutreachEnrollmentClaimedAtSourceEvidence`
  (`missing_claimed_from_status`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  claimed_at-implies-source CHECK — leaves queued / ready / contacted rows and
  claim UPDATEs alone)
- Exception message matches #1336 / #1791 (`Outreach enrollment claim source is required`)
- pgTAP plan=9 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachEnrollmentClaimedAtSourceEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **42**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1158 total / 1151 pass / 0 fail / 7 cancelled (inherited `recalculationCycles` cancelledByParent)
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK / main tip **#1360**

Do not also merge that once this soft-seq PR merges. Suggested merge order:
… → **#1793** → **this PR**.

## Out of scope

- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- tip stack through #1793 / #1792 / #1690–#1695 (already on tip)
