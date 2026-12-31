# Soft-seq ready: outreach enrollment last_sent_at evidence

Date: 2026-12-21 10:00Z  
Baseline tip: **#1786** `cursor/mise-outreach-enrollment-approved-at-evidence-soft-seq-ready` @ `01a0d2dc`  
Branch: `cursor/mise-outreach-enrollment-last-sent-at-evidence-soft-seq-ready`  
Alone-OK superseded: **#1669** (`cursor/mise-outreach-enrollment-last-sent-at-evidence-ready`)  
Draft tip superseded: **#1333**

## Gap

`public.outreach_enrollments.last_sent_at` is nullable so queued / ready /
processing / suppressed / attention_required rows can omit send time. Soft
table constraints do not require `last_sent_at` when `status` is `contacted`.
Tip #1786 / alone-OK #1668 close null `approved_at` on ready/contacted/completed
INSERT only; alone-OK #1670 / draft #1334 close null `last_sent_at` on
completed INSERT only. Hosted send stamps `last_sent_at` on UPDATE into
contacted, but service_role can still mint a contacted enrollment with
`last_sent_at` null — a send-pipeline claim that audit analysis cannot place
in send time.

## Soft-seq recon

Cherry-picked `f775b2ab` onto tip `#1786` with clean auto-merge (zero tip
file overlap beyond unrelated tip enrollment approved_at evidence).
Migration renamed forward from `20261210010000` →
`20261210320000_outreach_enrollment_last_sent_at_evidence.sql` so it
sorts after tip `20261210310000_outreach_enrollment_approved_at_evidence.sql`.

Alone soft contested fixtures already stamp coexistence evidence:

- contacted null-reject / explicit-null fixtures stamp `approved_at` so tip
  #1786 / alone-OK #1668 do not shadow this tip's exact error;
- contacted success fixtures and sibling ready / completed fixtures stamp
  `approved_at` once tip enrollment approved_at lands;
- leave queued alone;
- completed last_sent_at remains owned by alone-OK #1670 / draft #1334;
- tip stacks through #1786 already include enrollment approved_at, so no
  further tip-side stamps were required on this cut.

## Changes

- Domain helper `validateOutreachEnrollmentLastSentAtEvidence`
  (`missing_last_sent_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-timestamp CHECK — leaves queued/ready/completed rows and
  send UPDATEs alone)
- pgTAP plan=9 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachEnrollmentLastSentAtEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **33**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1130 total / 1123 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK ready **#1669**
- Draft **#1333**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1786** → **this PR**.

## Out of scope

- sibling enrollment tips (#1670–#1675) — soft-seq next after this tip
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- Re-inventing tip stack through #1786 / #1785 / #1690–#1695 (already on tip)

Deploy the additive migration before hosted use.
