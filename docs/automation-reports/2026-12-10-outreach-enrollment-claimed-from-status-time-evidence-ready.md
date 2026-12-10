# Outreach enrollment claimed_from_status time evidence ready-cut (2026-12-10 06:00Z)

## Gap

`public.outreach_enrollments.claimed_at` is nullable until a claim UPDATE stamps
the claim time. Soft constraints do not require `claimed_at` whenever
`claimed_from_status` is already set. Tips #1335/#1336 / ready #1672/#1673 only
gate the `status = 'processing'` INSERT path. Tip #1360 closes the inverse
direction (`claimed_at` ⇒ `claimed_from_status`). Direct / service_role inserts
can still mint a non-null `claimed_from_status` with `claimed_at` null on
queued / ready / contacted / processing / or any other status. Hosted claim
transitions stamp both fields together on UPDATE. Authenticated client DML is
revoked; enrollment writers INSERT queued/ready/awaiting_review then stamp
claim time on UPDATE.

## Change

- Domain: `validateOutreachEnrollmentClaimedFromStatusTimeEvidence` → `missing_claimed_at`
- Additive BEFORE INSERT tip only (no NOT NULL / claimed_from_status-implies-time CHECK)
- Exception message matches #1335 / #1672 (`Outreach enrollment claim time is required`)
  so overlapping processing+claimed_from_status+null-claimed_at rejects stay
  soft-merge safe
- Migration: `20261210060000_outreach_enrollment_claimed_from_status_time_evidence.sql`
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK / soft-seq

Orthogonal to tip stacks through #1673, including outreach enrollment
processing claimed_at (#1335 / #1672), processing claimed_from_status
(#1336 / #1673), processing approved_at (#1340 / #1671),
ready/contacted/completed approved_at (#1338 / #1668), contacted/completed
last_sent_at (#1333/#1334 / #1669/#1670), and claimed_at⇒source (#1360). Soft
contested merge:

- stamp `approved_at` on processing null-claimed_at reject / success fixtures
  so this tip coexists with #1671;
- stamp both claim fields on processing success so this tip coexists with
  companion #1360 and #1672/#1673;
- stamp `approved_at` on the ready null-claimed_at reject so this tip coexists
  with #1668;
- leave the processing-without-`claimed_from_status` escape Alone-OK (soft
  contested with #1671/#1672/#1673);
- leave queued alone.

Enrollment writers INSERT queued and stamp claim time on UPDATE. Ready re-cut
of draft **#1364** onto `origin/main` @ `78da7376`.

## Verification

- `npm run typecheck`
- focused claimed_from_status time suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker may be unavailable for `npm run supabase:test`

## Close when merged

Close draft **#1364**.
