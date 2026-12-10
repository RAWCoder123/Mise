# Outreach enrollment processing claimed_at evidence ready-cut (2026-12-10 04:00Z)

## Gap

`public.outreach_enrollments.claimed_at` is nullable for queued /
awaiting_review / ready / contacted / replied / suppressed enrollments. Soft
constraints do not require `claimed_at` when `status` is `processing`. Tips
#1333/#1334 / ready #1669/#1670 close null `last_sent_at` on
contacted/completed INSERT only; tip #1338 / ready #1668 close null
`approved_at` on ready/contacted/completed INSERT only; tip #1340 / ready
#1671 close null `approved_at` on processing INSERT only; tip #1336 closes
null `claimed_from_status` on processing INSERT only. Direct / service_role
inserts can mint processing with `claimed_at` null. Hosted claim already
stamps `claimed_at` on UPDATE into processing. Authenticated client DML is
revoked; enrollment writers INSERT queued/ready/awaiting_review then stamp
claim time on UPDATE.

## Change

- Domain: `validateOutreachEnrollmentProcessingClaimedAtEvidence` → `missing_claimed_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-timestamp CHECK)
- Migration: `20261210040000_outreach_enrollment_processing_claimed_at_evidence.sql`
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK / soft-seq

Orthogonal to tip stacks through #1671, including outreach enrollment
contacted/completed last_sent_at (#1333/#1334 / #1669/#1670),
ready/contacted/completed approved_at (#1338 / #1668), processing approved_at
(#1340 / #1671), and processing claimed_from_status (#1336). Soft contested
merge:

- stamp `approved_at` on processing null-reject / success / explicit-null
  fixtures so this tip coexists with #1671;
- stamp `claimed_from_status` on those same fixtures so this tip coexists
  with #1336;
- stamp `approved_at` and `last_sent_at` on the sibling contacted fixture so
  this tip coexists with #1668/#1669;
- stamp `approved_at` on the sibling ready fixture so this tip coexists with
  #1668;
- leave queued alone.

Enrollment writers INSERT queued and stamp claim time on UPDATE. Ready
re-cut of draft **#1335** onto `origin/main` @ `78da7376`.

## Verification

- `npm run typecheck` — passed
- focused processing claimed_at suite — 4/4 passed
- `npm test` — 687 / 680 pass / 0 fail / 7 cancelled
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Docker unavailable for `npm run supabase:test`

## Close when merged

Close draft **#1335**.
