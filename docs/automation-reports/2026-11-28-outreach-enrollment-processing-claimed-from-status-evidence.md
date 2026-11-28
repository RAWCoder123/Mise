# Outreach enrollment processing claimed_from_status evidence (2026-11-28)

## Gap

`public.outreach_enrollments.claimed_from_status` is nullable for queued / ready /
contacted / completed / suppressed enrollments. Soft constraints only validate
the enum when set; they do not require `claimed_from_status` when
`status = 'processing'`. Tip #1335 closes null `claimed_at` on processing
INSERT only. Direct / service_role inserts can mint `status = 'processing'`
with `claimed_from_status` null. Hosted claim stamps `claimed_from_status` on
UPDATE into processing. Authenticated client DML is revoked; enrollment
writers INSERT queued / ready / awaiting_review then stamp claim source on
UPDATE.

## Change

- Domain: `validateOutreachEnrollmentProcessingClaimedFromStatusEvidence` → `missing_claimed_from_status`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-source CHECK)
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1335, including processing claimed_at (#1335)
and outreach enrollment contacted/completed last_sent_at (#1333/#1334). Soft
contested merge: none expected — #1335 processing success fixtures already
stamp `claimed_from_status` alongside `claimed_at`. Enrollment writers
unaffected. Claim UPDATEs remain allowed. Claimed_at-without-processing remains
#1335's boundary under this tip.

## Verification

- `npm run typecheck` — passed
- focused processing claimed_from_status suite — 4/4 passed
- `npm test` — 0 fail (ClaimedFromStatus suite included; 7 pre-existing
  `recalculationCycles` cancelledByParent hang cancellations unrelated to this tip)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Docker unavailable for `npm run supabase:test`
