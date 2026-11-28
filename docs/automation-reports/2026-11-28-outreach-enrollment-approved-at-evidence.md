# Outreach enrollment approved_at evidence (2026-11-28)

## Gap

`public.outreach_enrollments.approved_at` is nullable for queued /
awaiting_review / processing / replied / suppressed enrollments. Soft
constraints do not require `approved_at` when `status` is `ready`,
`contacted`, or `completed`. Tips #1333 / #1334 close null `last_sent_at` on
contacted / completed INSERT only. Direct / service_role inserts can mint
send-pipeline statuses with `approved_at` null. Hosted lead approval stamps
`approved_at` on UPDATE while status is still queued. Authenticated client DML
is revoked; enrollment writers INSERT queued then stamp approval time on
UPDATE.

## Change

- Domain: `validateOutreachEnrollmentApprovedAtEvidence` → `missing_approved_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-approval CHECK)
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1337, including outreach enrollment
contacted/completed last_sent_at (#1333/#1334), processing claimed_at /
claimed_from_status (#1335/#1336), and outreach message approved_at (#1337).
Soft contested merge: #1333 / #1334 contacted / completed success fixtures and
sibling ready fixtures that omit `approved_at` need the approval timestamp once
this lands. Leave replied / interested / not_interested alone — webhook can
reply from queued without a prior approval stamp. Enrollment writer unaffected.
Approval / send UPDATEs remain allowed.

## Verification

- `npm run typecheck` — passed
- focused approved_at suite — 4/4 passed
- `npm test` — 680 passed / 0 fail / 7 cancelled (pre-existing recalculationCycles)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Docker unavailable for `npm run supabase:test`
