# Outreach enrollment claimed_at source evidence (2026-11-29)

## Gap

`public.outreach_enrollments.claimed_from_status` is nullable until a claim
UPDATE stamps the prior queue status. Soft constraints do not require
`claimed_from_status` whenever `claimed_at` is already set. Tips #1335/#1336
only gate the `status = 'processing'` INSERT path. Direct / service_role
inserts can still mint a non-null `claimed_at` with `claimed_from_status` null
on queued / ready / contacted / processing / or any other status. Hosted claim
transitions stamp both fields together on UPDATE. Authenticated client DML is
revoked.

## Change

- Domain: `validateOutreachEnrollmentClaimedAtSourceEvidence` →
  `missing_claimed_from_status`
- Additive BEFORE INSERT tip only (no NOT NULL / claimed_at-implies-source CHECK)
- Exception message matches #1336 (`Outreach enrollment claim source is required`)
  so overlapping processing+claimed_at+null-source rejects stay soft-merge safe
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1359, including processing claimed_at (#1335)
and processing claimed_from_status (#1336). Soft contested merge: none expected
— #1335/#1336 processing success fixtures already stamp `claimed_from_status`
alongside `claimed_at`, and the overlapping reject path raises the same
exception message. Leave queued/ready/contacted inserts without `claimed_at`
alone. Outreach-agent claim writers are UPDATE-only and unaffected.

## Verification

- `npm run typecheck`
- focused claimed_at source suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker may be unavailable for `npm run supabase:test`
