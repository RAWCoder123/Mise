# Soft-seq ready: outreach enrollment attention_required approved_at evidence

Date: 2026-12-21 16:00Z  
Baseline tip: **#1792** `cursor/mise-outreach-enrollment-claimed-from-status-time-evidence-soft-seq-ready` @ `60a8405c`  
Branch: `cursor/mise-outreach-enrollment-attention-approved-at-evidence-soft-seq-ready`  
Alone-OK superseded: **#1675** (`cursor/mise-outreach-enrollment-attention-approved-at-evidence-ready`)  
Draft tip superseded: **#1358**

## Gap

`public.outreach_enrollments.approved_at` is nullable because queued /
awaiting_review / replied / suppressed enrollments legitimately leave it null
until a later lead-approval UPDATE stamps the timestamp (and webhook reply
paths may leave it null forever). Soft constraints do not require `approved_at`
when `status` is `attention_required`. Tip #1786 / alone-OK #1668 closes null
`approved_at` on ready / contacted / completed INSERT only; tip #1789 /
alone-OK #1671 closes null `approved_at` on processing INSERT only. Direct /
service_role inserts can still mint `attention_required` with `approved_at`
null. Hosted attention transitions are UPDATE-only from `processing` (agent)
or `contacted` / `completed` (webhook) paths that already carried approval
time. Authenticated client DML is revoked; enrollment writers INSERT queued
and stamp approval time on UPDATE.

## Soft-seq recon

Cherry-picked `d4714e8c` onto tip `#1792` with clean auto-merge.
Migration renamed forward from `20261210070000` →
`20261210380000_outreach_enrollment_attention_approved_at_evidence.sql`
so it sorts after tip
`20261210370000_outreach_enrollment_claimed_from_status_time_evidence.sql`.

Soft contested fixtures:

- processing sibling INSERT stamps `approved_at` + both claim fields so tip
  #1789 / #1790 / #1791 / #1792 / alone-OK #1671 / #1672 / #1673 / #1674 do not
  fire first;
- ready sibling INSERT stamps `approved_at` for tip #1786 / alone-OK #1668;
- processing UPDATE seed stamps claim fields + `approved_at` for tip claim /
  approval coexistence, then clears claim fields on the attention UPDATE;
- leave queued alone;
- leave awaiting_review / replied / interested / not_interested / suppressed
  alone;
- tip stacks through #1792 already include enrollment approved_at,
  contacted/completed last_sent_at, processing approved_at, processing
  claimed_at, processing claimed_from_status, and claimed_from_status⇒time.

## Changes

- Domain helper `validateOutreachEnrollmentAttentionApprovedAtEvidence`
  (`missing_approved_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  status-implies-approval CHECK — leaves queued / reply / suppression rows and
  attention UPDATEs alone)
- pgTAP plan=9 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/outreachEnrollmentAttentionApprovedAtEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **39**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1154 total / 1147 pass / 0 fail / 7 cancelled (inherited `recalculationCycles` cancelledByParent)
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK ready **#1675**
- Draft **#1358**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1792** → **this PR**.

## Out of scope

- companion claimed_at⇒source tip #1360 (not yet on tip)
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
