# Soft-seq ready: outreach enrollment approved_at evidence

Date: 2026-12-21 09:00Z  
Baseline tip: **#1785** `cursor/mise-outreach-lead-approved-at-evidence-soft-seq-ready` @ `c47f6e5f`  
Branch: `cursor/mise-outreach-enrollment-approved-at-evidence-soft-seq-ready`  
Alone-OK superseded: **#1668** (`cursor/mise-outreach-enrollment-approved-at-evidence-ready`)  
Draft tip superseded: **#1338**

## Gap

`public.outreach_enrollments.approved_at` is nullable so queued /
awaiting_review / processing / replied / suppressed /
attention_required rows can omit approval time. Soft table constraints
do not require `approved_at` when `status` is `ready`, `contacted`, or
`completed`. Alone-OK tips #1669 / #1670 close null `last_sent_at` on
contacted / completed INSERT only. Hosted lead approval stamps
`approved_at` on UPDATE while status is still queued, and later
send-pipeline UPDATEs preserve that approval timestamp, but
service_role can still mint a ready / contacted / completed enrollment
with `approved_at` null — a send-pipeline claim that audit analysis
cannot place back onto an approved lead.

## Soft-seq recon

Cherry-picked `76a71065` onto tip `#1785` with clean auto-merge (zero tip
file overlap with lead/message/campaign/inventory soft-seq tips).
Migration renamed forward from `20261210000000` →
`20261210310000_outreach_enrollment_approved_at_evidence.sql` so it
sorts after tip `20261210300000_outreach_lead_approved_at_evidence.sql`.

Alone soft contested fixtures already stamp coexistence evidence:

- contacted / completed null-reject fixtures stamp `last_sent_at` so
  alone-OK #1669 / #1670 (draft #1333 / #1334) do not shadow this tip's
  exact error;
- leave queued / processing / replied / awaiting_review inserts without
  `approved_at` alone;
- leave replied / interested / not_interested alone — webhook can reply
  from queued without a prior approval stamp;
- tip stacks through #1785 are leads / messages / campaigns / inventory,
  so enrollment fixtures need no tip-side lead/campaign coexistence
  stamps beyond draft campaign + `new` leads (already present).

## Changes

- Domain helper `validateOutreachEnrollmentApprovedAtEvidence`
  (`missing_approved_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-approval CHECK — leaves queued/reply/suppression rows
  and approval/send UPDATEs alone)
- pgTAP plan=9 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachEnrollmentApprovedAtEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **36**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1126 total / 1126 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK ready **#1668**
- Draft **#1338**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1785** → **this PR**.

## Out of scope

- sibling enrollment tips (#1669–#1675) — soft-seq next after this tip
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- Re-inventing tip stack through #1785 / #1784 / #1690–#1695 (already on tip)

Deploy the additive migration before hosted use.
