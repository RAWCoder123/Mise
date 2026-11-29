# Outreach campaign paused approved_at evidence

Date: 2026-11-29  
Baseline: `origin/main` @ `78da7376`

## Gap

Soft constraints only require `approved_at` when `outreach_campaigns.status = 'active'`. Tip #1343 closes null `activated_at` on paused INSERT only. Hosted create INSERTs `draft`, activate UPDATEs stamp `approved_at` + `activated_at`, and pause UPDATEs retain approval time. Direct INSERT can still mint `paused` with null `approved_at` — a paused campaign that was never approved.

## Change

- Domain: `validateOutreachCampaignPausedApprovedAtEvidence` → `missing_approved_at`
- Additive BEFORE INSERT tip only (no NOT NULL / status-implies-approval CHECK)
- Preserves draft / active / completed inserts and pause / activate UPDATEs
- Alone-OK vs tip stacks #1263–#1348 (sibling of #1343 paused activated_at / #1332 active activated_at)
- Soft contested merge: fail fixtures stamp `activated_at` so #1343 does not shadow this tip’s exact error; #1343 paused success fixtures already stamp `approved_at`

## Verification

- `npm run typecheck`
- focused paused approved_at suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test` (pgTAP source committed)

## Leave alone

- draft / active / completed without `approved_at` under this tip (active already has soft CHECK)
- paused without `activated_at` (#1343)
- active without `activated_at` (#1332)
