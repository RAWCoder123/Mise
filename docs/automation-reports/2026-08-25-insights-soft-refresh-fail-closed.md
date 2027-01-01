# Insights soft-refresh fail-closed (false empty / learning claims)

Date: 2026-12-31  
Branch: `cursor/mise-insights-soft-refresh-fail-closed-soft-seq-ready`  
Soft-seq tip: `#1949` @ `e35aa0d4`  
Alone-OK / main tip superseded: draft `#167`

## Gap

Soft-refresh load failures on Insights already set `hubLoadState` to `error` and
cleared restaurant-scoped `visible*` arrays via `hubReady`. The UI still rendered:

- manager summary copy claiming Mise is waiting for / learning signals
- Daily Brief empty-calm copy
- manager brief "still learning" empty state
- sales trend / analytics empty copy claiming no recorded sales

That falsely presented an unavailable hub as calm or empty learning.

## Fix

- Derive `hubUnavailable` from shared hub load state.
- Capture load failures with `captureMiseError` only after lifecycle guards accept the request.
- Restaurant-scoped `hubLoadErrorRestaurantId`: retry clears only after accepted success (Greptile P1).
- When unavailable: use unavailable summary/next-step copy, hide Daily Brief /
  severity filters / empty-learning brief / memory board, and pass
  `unavailable` into sales trend + analytics so they do not claim missing sales.
- Add EN / ES / zh-Hans catalog keys for unavailable surfaces.

## Soft contested (keep tip)

- Tip pilot readiness soft-refresh invalidation / OrdersPilotReadinessNotice
- Settings + Gmail + POS + Orders soft-refresh fail-closed and tip-stack CTS pins

## Paths

- `app/(tabs)/insights.tsx`
- `i18n/catalog.ts`
- `tests/pilotUiSafety.test.ts`
- `tests/clientTenantSafety.test.ts`
- `docs/automation-reports/2026-08-25-insights-soft-refresh-fail-closed.md`

## Verification

- `npm run typecheck`
- focused invent Insights pins + tip soft-refresh CTS pins
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`

## Do not redo

- Overlap with Orders Gmail unavailable (#166 / #1949), Settings/POS/Gmail soft-refresh
  (#163–#165 / #1945–#1948), hub draft-preserve (#155–#162), readiness gates.
