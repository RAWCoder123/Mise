# Outreach enrollment processing approved_at evidence ready-cut (2026-12-10 03:00Z)

## Gap

`public.outreach_enrollments.approved_at` is nullable for queued /
awaiting_review / replied / suppressed enrollments. Soft constraints do not
require `approved_at` when `status` is `processing`. Tip #1338 / ready #1668
close null `approved_at` on ready / contacted / completed INSERT only; tips
#1335 / #1336 close null `claimed_at` / `claimed_from_status` on processing
INSERT only. Direct / service_role inserts can mint processing with
`approved_at` null. Hosted claim selection already requires
`enrollment.approved_at is not null` before UPDATE into processing.
Authenticated client DML is revoked; enrollment writers INSERT queued then
stamp approval time on UPDATE.

## Change

- Domain: `validateOutreachEnrollmentProcessingApprovedAtEvidence` → `missing_approved_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-approval CHECK)
- Migration: `20261210030000_outreach_enrollment_processing_approved_at_evidence.sql`
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK / soft-seq

Orthogonal to tip stacks through #1670, including outreach enrollment
ready/contacted/completed approved_at (#1338 / #1668), processing claimed_at /
claimed_from_status (#1335/#1336), completed last_sent_at (#1334 / #1670), and
outreach message tips through #1667. Soft contested merge:

- stamp `claimed_at` / `claimed_from_status` on processing null-reject /
  success / explicit-null fixtures so this tip coexists with #1335/#1336;
- stamp `approved_at` on the sibling ready fixture so this tip coexists with
  #1668;
- leave awaiting_review alone (precedes lead approval);
- leave replied / interested / not_interested alone (webhook path).

Enrollment writers INSERT queued and stamp approval time on UPDATE. Ready
re-cut of draft **#1340** onto `origin/main` @ `78da7376`.

## Verification

- `npm run typecheck` — passed
- focused processing approved_at suite — 4/4 passed
- `npm test` — 687 / 680 pass / 0 fail / 7 cancelled
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Docker unavailable for `npm run supabase:test`

## Close when merged

Close draft **#1340**.
