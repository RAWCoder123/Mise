# Soft-seq ready: Home/Orders pilot readiness UI

- Date: 2026-12-30 20:00Z
- Alone-OK / main tip superseded: **#1463** (also supersedes drafts **#714** / **#177** / **#145**)
- Soft-seq ready branch: `cursor/mise-home-orders-pilot-readiness-soft-seq-ready`
- Stacked on tip **#1939** `@ d44f46d4` (`cursor/mise-commit-signals-readiness-soft-seq-ready`)

## Invent

Cherry-picked onto tip:

1. `1ff42881` Gate Home and Orders recommend approve on pilot readiness
2. `af6b8218` Fail closed on Orders soft-refresh readiness race
3. `916ced91` Docs: Home/Orders pilot readiness UI main rebase
4. `0204efd3` Avoid Home readiness hint key collision with approve tip

## Soft contested recon

- `app/(tabs)/orders.tsx`: keep tip `fetchLatestSupplierOrderDeliveryEvidence` / delivery evidence state **and** invent `fetchPilotReadiness` gate; soft-refresh still clears readiness immediately.
- `i18n/catalog.ts`: keep tip post-approve `home.approvals.readinessBlocked` + `home.approvals.readinessUnavailable`; add invent proactive `home.approvals.readinessBlockedHint` and `home.readiness.*` / `orders.readiness.*` banners.
- `app/(tabs)/home.tsx`: keep tip approve-path readiness error mapping; invent proactive UI gate + hint key.

No migration. Soft additive with tip commit-signals / recommend-generation / approve / pilot-readiness RPC / verification-gate / cupful-alias / MISE-005D / dependency-audit stack.

## Assertion plan (from source)

- `tests/pilotRecommendUiGate.test.ts`: **21** `assert.*` call sites / **7** `test(` cases
- `tests/pilotUiSafety.test.ts`: tip had **13** assert / **5** tests; invent adds **15** assert / **3** tests → current **28** / **8**
- Invent assert.* call sites from source: **36** across invent-dedicated + invent-added safety pins

## Verification

- `npm run typecheck` — passed
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Focused invent + safety pins: 15/15 pass (`pilotRecommendUiGate` 7 + invent/safety Home/Orders readiness pins)
- `npm test`: **1859** total / **1859** pass / **0** fail / **0** cancelled (tip #1939 recorded 1849; **+10** dedicated)

## Suggested merge order

… → **#1939** → this soft-seq PR (close #1463/#714/#177/#145 when it merges; do not also merge those; this already includes #1939…#1690).
