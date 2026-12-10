# Outreach enrollment processing claimed_from_status evidence ready-cut (2026-12-10 05:00Z)

## Gap

`public.outreach_enrollments.claimed_from_status` is nullable for queued /
awaiting_review / ready / contacted / replied / completed / suppressed
enrollments. Soft constraints only validate the enum when set; they do not
require `claimed_from_status` when `status` is `processing`. Tip #1335 / ready
#1672 closes null `claimed_at` on processing INSERT only; tip #1340 / ready
#1671 closes null `approved_at` on processing INSERT only; tips #1333/#1334 /
ready #1669/#1670 close null `last_sent_at` on contacted/completed INSERT only;
tip #1338 / ready #1668 closes null `approved_at` on ready/contacted/completed
INSERT only. Direct / service_role inserts can mint processing with
`claimed_from_status` null. Hosted claim already stamps `claimed_from_status`
on UPDATE into processing. Authenticated client DML is revoked; enrollment
writers INSERT queued/ready/awaiting_review then stamp claim source on UPDATE.

## Change

- Domain: `validateOutreachEnrollmentProcessingClaimedFromStatusEvidence` → `missing_claimed_from_status`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-source CHECK)
- Migration: `20261210050000_outreach_enrollment_processing_claimed_from_status_evidence.sql`
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK / soft-seq

Orthogonal to tip stacks through #1672, including outreach enrollment
processing claimed_at (#1335 / #1672), processing approved_at (#1340 / #1671),
ready/contacted/completed approved_at (#1338 / #1668), and contacted/completed
last_sent_at (#1333/#1334 / #1669/#1670). Soft contested merge:

- stamp `claimed_at` and `approved_at` on processing null-reject / success /
  explicit-null fixtures so this tip coexists with #1672/#1671;
- stamp `approved_at` and `last_sent_at` on the sibling contacted fixture so
  this tip coexists with #1668/#1669;
- stamp `approved_at` on the sibling ready fixture so this tip coexists with
  #1668;
- leave queued alone.

Enrollment writers INSERT queued and stamp claim source on UPDATE. Ready
re-cut of draft **#1336** onto `origin/main` @ `78da7376`.

## Verification

- `npm run typecheck` — passed
- focused processing claimed_from_status suite — 4/4 passed
- `npm test` — 687 / 680 pass / 0 fail / 7 cancelled
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Docker unavailable for `npm run supabase:test`

## Close when merged

Close draft **#1336**.
