# Outreach enrollment processing approved_at evidence (2026-11-28)

## Gap

`public.outreach_enrollments.approved_at` is nullable for queued /
awaiting_review / replied / suppressed enrollments. Soft constraints do not
require `approved_at` when `status` is `processing`. Tip #1338 closes null
`approved_at` on ready / contacted / completed INSERT only; tips #1335 / #1336
close null `claimed_at` / `claimed_from_status` on processing INSERT only.
Direct / service_role inserts can mint processing with `approved_at` null.
Hosted claim selection already requires `enrollment.approved_at is not null`
before UPDATE into processing. Authenticated client DML is revoked; enrollment
writers INSERT queued then stamp approval time on UPDATE.

## Change

- Domain: `validateOutreachEnrollmentProcessingApprovedAtEvidence` → `missing_approved_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-approval CHECK)
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1339, including outreach enrollment
ready/contacted/completed approved_at (#1338), processing claimed_at /
claimed_from_status (#1335/#1336), and outreach message sending approved_at
(#1339). Soft contested merge: #1335 / #1336 processing success fixtures that
omit `approved_at` need the approval timestamp once this lands. Leave
awaiting_review alone — that status precedes lead approval. Leave replied /
interested / not_interested alone — webhook can reply from queued without a
prior approval stamp. Enrollment writer unaffected. Claim UPDATEs remain
allowed.

## Verification

- `npm run typecheck` — passed
- focused processing approved_at suite — 4/4 passed
- `npm test` — 680 passed / 0 fail / 7 cancelled (pre-existing recalculationCycles)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Docker unavailable for `npm run supabase:test`
