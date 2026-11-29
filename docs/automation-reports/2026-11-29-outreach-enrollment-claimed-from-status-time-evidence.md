# Outreach enrollment claimed_from_status time evidence (2026-11-29)

## Gap

`public.outreach_enrollments.claimed_at` is nullable until a claim UPDATE stamps
the claim time. Soft constraints do not require `claimed_at` whenever
`claimed_from_status` is already set. Tips #1335/#1336 only gate the
`status = 'processing'` INSERT path. Tip #1360 closes the inverse direction
(`claimed_at` ⇒ `claimed_from_status`). Direct / service_role inserts can still
mint a non-null `claimed_from_status` with `claimed_at` null on queued / ready /
contacted / processing / or any other status. Hosted claim transitions stamp
both fields together on UPDATE. Authenticated client DML is revoked.

## Change

- Domain: `validateOutreachEnrollmentClaimedFromStatusTimeEvidence` →
  `missing_claimed_at`
- Additive BEFORE INSERT tip only (no NOT NULL / claimed_from_status-implies-time CHECK)
- Exception message matches #1335 (`Outreach enrollment claim time is required`)
  so overlapping processing+claimed_from_status+null-claimed_at rejects stay
  soft-merge safe
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1363, including processing claimed_at (#1335),
processing claimed_from_status (#1336), and claimed_at⇒source (#1360). Soft
contested merge: companion claimed_at⇒source tip #1360 only — overlapping
success fixtures already stamp both fields together, and the overlapping reject
path raises the same exception message as #1335. Leave queued/ready/contacted
inserts without `claimed_from_status` alone. Outreach-agent claim writers are
UPDATE-only and unaffected.

## Verification

- `npm run typecheck`
- focused claimed_from_status time suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker may be unavailable for `npm run supabase:test`
