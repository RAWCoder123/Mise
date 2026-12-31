# Soft-seq: Fail closed operational signal commits without pilot canRecommend

Date: 2026-12-30 (cron automation)
Alone-OK / main tip superseded: **#1464** (ready invent; also supersedes draft **#715**)
Stacked on tip: **#1938** @ `a354c56f` (`cursor/mise-recommend-generation-readiness-soft-seq-ready`)

## Problem

Purchase approve/create and recommendation-generation gates alone still leave a
fail-open path: `service_commit_operational_signals` / Edge POS sync / count /
recipe mutations can persist system `mise_rules` purchase recommendations when
pilot `canRecommend` is false.

## Soft-seq

- Cherry-pick of `87ba926d` + docs `0af8237a` (ready invent #1464) onto tip #1938
- Soft contested: none (helpers `normalize_pilot_match_text`,
  `sale_requires_provider_identity`, and `evaluate_pilot_can_recommend` are
  byte-identical to tip `20261211800000`; CREATE OR REPLACE retained as soft
  additive)
- Soft additive with tip recommend-generation / approve / pilot-readiness RPC /
  verification-gate / cupful-alias / MISE-005D / dependency-audit stack
- Migration remap: `20261008130000` → `20261211810000` past tip pilot-recommend
  RPC gate `20261211800000`; static pin in
  `tests/commitOperationalSignalsReadinessGate.test.ts` retargeted
- **Supersedes #1464 / #715** — close them when this merges; do not also merge
  those

## Fix

- `private.commit_operational_signals` evaluates
  `private.evaluate_pilot_can_recommend` after authorization and empties
  `p_recommendations` when `canRecommend` is not true
- Insights still replace; emptying recommendations clears stale pending
  `mise_rules` / `legacy_client` rows via the existing delete path
- Signal status still advances to `current`
- Does not wrap approve/create purchase RPCs (already on tip via #1935/#1936)

## Verification

- pgTAP assertion call sites from source (`ok|is|isnt|throws_ok|lives_ok`):
  **8** (matches `plan(8)`)
- Focused `commitOperationalSignalsReadinessGate`: **2/2**
- Soft-contested tip readiness suites (`pilotRecommendReadinessRpcGate`,
  `pilotRecommendGenerationGate`, `pilotApproveReadinessGate`,
  `pilotReadiness`): **21/21**
- Soft contested: none
- `npm test` **1849** / **1849** pass / 0 fail / 0 cancelled (tip #1938 was
  1847; +2 dedicated commit-signals pins)
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test` this hour; fixtures and plan
  counts are source-pinned

## Suggested merge order

… → **#1938** → this PR (close #1464/#715 when it merges; do not also merge
those; this already includes #1938…#1690).

Next alone-OK invent after scout: remaining open alone-OK tips in the
pilot-readiness chain (**#1465** Today readiness / **#1463** Home+Orders UI
gate / **#1466** Ask Mise grounding / **#1461** POS planning sync state —
migration renumber past tip) and other alone-OK invents not already soft-seq'd;
avoid contested receive #670/#1108–#1109 and leave alone approval pairing
#1365/#1366; do not re-cut tip stack through this PR / #1938 or
tip-already-present evidence; do not re-cut already-ready **#1349**; do not
re-cut #1464/#715 after this lands; do not re-cut #1462/#1938, #1459/#1937,
#1460/#1936, #1457/#1935, #1456/#1934, #1472/#1933, #1468/#1932, #1458/#1931,
#1467/#1930, or tip stack through #1938.
