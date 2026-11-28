# Outreach campaign paused activated_at evidence (2026-11-28)

## Gap

`public.outreach_campaigns.activated_at` is nullable for draft / paused /
completed campaigns. Soft constraints only require `approved_at` when
`status = 'active'`. Tip #1332 closes null `activated_at` on active INSERT
only. Direct / service_role inserts can mint `status = 'paused'` with
`activated_at` null — a paused campaign that was never activated. Hosted
`pauseCampaign` UPDATEs from active to paused and retains `activated_at`.
Authenticated client DML is revoked; create writers INSERT draft then activate
on UPDATE before any pause.

## Change

- Domain: `validateOutreachCampaignPausedActivatedAtEvidence` → `missing_activated_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-timestamp CHECK)
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1342, including outreach campaign activated_at
on active (#1332). Soft contested merge: #1332 paused success fixtures that
omit `activated_at` need the timestamp once this lands. Leave draft / active /
completed alone — #1332 owns active; draft and completed remain unconstrained
here.

## Verification

- `npm run typecheck` — passed
- focused paused activated_at suite — 4/4 passed
- `npm test` — 680 passed / 0 fail / 7 cancelled (pre-existing recalculationCycles)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Docker unavailable for `npm run supabase:test`
