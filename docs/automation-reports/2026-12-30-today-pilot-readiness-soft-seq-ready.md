# Soft-seq ready: Today pilot readiness UI

- Date: 2026-12-30 21:00Z
- Alone-OK / main tip superseded: **#1465** (also supersedes draft **#148**)
- Soft-seq ready branch: `cursor/mise-today-pilot-readiness-soft-seq-ready`
- Stacked on tip **#1940** `@ b5870dfa` (`cursor/mise-home-orders-pilot-readiness-soft-seq-ready`)

## Invent

Cherry-picked onto tip:

1. `bd18c3b2` Surface fail-closed pilot readiness on Today
2. `e63b1a70` Gate Today pilot readiness with owner handoff for connections

## Soft contested recon

- `app/(tabs)/today.tsx`: keep tip operating-plan / floor-note / finding-feedback hub load contract **and** invent `fetchPilotReadiness` fail-closed gate with soft-reload clearing.
- `i18n/catalog.ts`: keep tip Home/Orders readiness approve keys; add invent `today.readiness.*` EN/ES/zh-Hans including owner-handoff POS/Gmail labels.
- `tests/pilotUiSafety.test.ts`: keep tip Home/Orders readiness safety pins; add invent Today readiness consumption pins.

No migration. Soft additive with tip Home/Orders readiness UI / commit-signals / recommend-generation / approve / pilot-readiness RPC / verification-gate / cupful-alias / MISE-005D / dependency-audit stack.

## Assertion plan (from source)

- `tests/todayPilotReadiness.test.ts`: **30** `assert.*` call sites / **6** `test(` cases
- `tests/pilotUiSafety.test.ts` invent-added Today pin: **14** `assert.*` call sites / **1** `test(` case
- Invent assert.* call sites from source: **44** across invent-dedicated + invent-added safety pins

## Verification

- `npm run typecheck` — passed
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- Focused invent + safety pins: 15/15 pass (`todayPilotReadiness` 6 + `pilotUiSafety` 9 including invent Today pin)
- `npm test`: **1866** total / **1866** pass / **0** fail / **0** cancelled (tip #1940 recorded 1859; **+7** dedicated)

## Suggested merge order

… → **#1940** → this soft-seq PR (close #1465/#148 when it merges; do not also merge those; this already includes #1940…#1690).
