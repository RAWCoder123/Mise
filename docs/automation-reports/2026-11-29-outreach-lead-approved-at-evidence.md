# Outreach lead approved_at evidence (2026-11-29)

## Gap

`public.outreach_leads.approved_at` is nullable for new / bounced /
unsubscribed / invalid leads. Soft constraints only require `approved_at`
(with `verified_at`) when `status = 'approved'`. Direct / service_role inserts
can mint `contacted` / `replied` / `interested` / `not_interested` with
`approved_at` null. Hosted lead creation INSERTs `new`, then stamps approval
time on UPDATE. Authenticated client DML is revoked; lead writers INSERT new
then stamp approval time on UPDATE.

## Change

- Domain: `validateOutreachLeadApprovedAtEvidence` → `missing_approved_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-approval CHECK)
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1346, including outreach enrollment approved_at
(#1338/#1340) and outreach message approved_at (#1337/#1339). Soft contested
merge: none of today's outreach_leads INSERT fixtures mint post-funnel
statuses. Leave new / approved / bounced / unsubscribed / invalid inserts
without `approved_at` alone. Leave `verified_at` for a sibling tip. Lead
writer unaffected. Approval / send / reply UPDATEs remain allowed.

## Verification

- `npm run typecheck` — passed
- focused approved_at suite — 4/4 passed
- `npm test` — 680 passed / 0 fail / 7 cancelled (pre-existing recalculationCycles)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Docker unavailable for `npm run supabase:test`
