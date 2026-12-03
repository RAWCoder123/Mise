# Home / Orders pilot readiness UI — ready tip

Date: 2026-12-03  
Branch: `cursor/mise-home-orders-pilot-readiness-ready`  
Baseline: `origin/main` @ `78da7376`  
Source draft: #714 (`cursor/mise-home-orders-pilot-readiness-main-rebase`)  
Supersedes: open drafts #714, #177, #145 when this lands

## Why this ready cut

Backend/application readiness gates are already tipped ready (#1457 RPC, #1460 approve, #1462 generation). On `main`, Home and Orders still expose one-tap approve without consuming `fetchPilotReadiness`, so operators hit opaque failures instead of a clear setup path.

## Change

Cherry-pick of draft #714 onto current main, plus one merge-safety rename:

- Shared `pilotRecommendUiGate` presentation helper
- Home and Orders load `fetchPilotReadiness`, show material setup/send banners, and route Review setup to `/settings/pos`
- Orders soft reload clears readiness immediately so approve cannot race on a stale `canRecommend` window
- EN/ES/zh-Hans copy plus pins in `tests/pilotRecommendUiGate.test.ts` and `tests/pilotUiSafety.test.ts`
- Proactive Home approval-row copy uses `home.approvals.readinessBlockedHint` so it does not collide with #1460’s post-approve error key `home.approvals.readinessBlocked`

## Stacking

- Alone-OK beside #1457 (server RPC), #1460 (application approve), #1462 (generation), and #1461 (POS planning stale)
- Suggested merge after #1460 so approve error copy and proactive UI land without catalog conflicts
- Close drafts #714 / #177 / #145 when merged

## Verification

- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm test`: 693 total / 686 pass / 0 fail / 7 cancelled (inherited withTimeout settle)
