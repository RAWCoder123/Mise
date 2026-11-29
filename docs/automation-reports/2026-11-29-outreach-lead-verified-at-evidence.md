# Outreach lead verified_at evidence (2026-11-29)

## Gap

`public.outreach_leads.verified_at` is nullable for new / bounced /
unsubscribed / invalid leads. Soft constraints only require `verified_at`
(with `approved_at`) when `status = 'approved'`. Direct / service_role inserts
can mint `contacted` / `replied` / `interested` / `not_interested` with
`verified_at` null. Hosted lead creation INSERTs `new`, then stamps verification
time on UPDATE. Authenticated client DML is revoked; lead writers INSERT new
then stamp verification time on UPDATE.

## Change

- Domain: `validateOutreachLeadVerifiedAtEvidence` → `missing_verified_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-verification CHECK)
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1347, including outreach lead approved_at
(#1347). Soft contested merge: none of today's outreach_leads INSERT fixtures
mint post-funnel statuses without verified_at. Fail fixtures stamp
`approved_at` so #1347 does not shadow this tip's exact error. Leave new /
approved / bounced / unsubscribed / invalid inserts without `verified_at`
alone. Leave `approved_at` to #1347. Lead writer unaffected. Approval / send /
reply UPDATEs remain allowed.

## Verification

- `npm run typecheck` — passed
- focused verified_at suite — 4/4 passed
- `npm test` — 687 passed / 0 fail / 0 cancelled
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Docker unavailable for `npm run supabase:test`
