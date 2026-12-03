# Commit operational signals readiness gate — ready tip

Date: 2026-12-03  
Branch: `cursor/mise-commit-signals-readiness-ready`  
Baseline: `origin/main` @ `78da7376`  
Source draft: #715 (`cursor/mise-commit-signals-readiness-main-rebase`)

## Why this ready cut

Even with purchase approve/create gated, POS sync / count / recipe mutations can still persist Edge-generated recommendations through `service_commit_operational_signals` when `canRecommend` is false. That leaves a fail-open path for system recommendations.

## Change

Cherry-pick of draft #715 onto current main:

- Migration `20261008130000_commit_operational_signals_readiness_gate.sql` empties recommendations when `evaluate_pilot_can_recommend` is not true, while still replacing insights and advancing signal status
- Alone-OK helper includes `evaluate_pilot_can_recommend` (same contract as #1457’s `20261008120000_…`) so this tip can land independently
- Does not wrap approve/create purchase RPCs — that remains #1457 / #1460
- Static pins in `tests/commitOperationalSignalsReadinessGate.test.ts`; pgTAP plan 8 derived from assertion call sites

## Stacking

- Prefer merge after #1457 so the shared helper lands once, then this tip updates `commit_operational_signals`
- Alone-OK beside #1460 / #1462 / #1463 Home-Orders UI / #1461 POS planning
- Close draft #715 when merged

## Verification

- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- focused: `commitOperationalSignalsReadinessGate` (2/2)
- `npm test`: 685 total / 678 pass / 0 fail / 7 cancelled (inherited withTimeout settle)
