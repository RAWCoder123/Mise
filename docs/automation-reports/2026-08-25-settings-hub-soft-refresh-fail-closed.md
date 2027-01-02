# Settings hub soft-refresh fail-closed (soft-seq 2026-12-31)

## Gap

On soft-refresh load failure, Settings hid restaurant-scoped rows via
`hubReady ? … : null/[]`. The Gmail integration row then fell through
`gmailConnectionBadge(null)` to **Not connected**, and Suppliers showed **0**.
Operators could read a failed refresh as a disconnected Gmail sender or an empty
supplier directory. The danger notice also asked them to reopen the screen
instead of offering an in-place Retry.

## Closed

- Gmail row presents **Unavailable** (danger tone) when hub load state is `error`
- Supplier count presents **Unavailable** instead of `0` while errored; omits the
  count while still loading
- Dedicated danger `StatusNotice` with body copy + `common.retry` and an
  accessibility label
- Restaurant-scoped menu actions remain locked until `hubReady`
- Last-known email connection is retained in state for recovery and is not
  rendered as authority while errored
- Retry preserves the unavailable state until a fresh authoritative load
  succeeds, so a slow retry never flashes a false disconnected or zero-supplier
  state
- Load failures are tagged to the restaurant that produced them
  (`hubLoadErrorRestaurantId`)
- EN / ES / zh-Hans catalog keys for unavailable suppliers, load body, and retry
  a11y (reuses tip Gmail unavailable status strings)

## Soft contested with tip #1947

Kept tip Gmail detail soft-refresh / return-verification lifecycle, POS
soft-refresh fail-closed, AppState soft refresh, pilot readiness gates, and
tip-stack client-tenant pins. Settings hub only fails closed the Settings-level
Gmail badge and supplier count presentation.

## Paths

- `app/(tabs)/settings.tsx`
- `i18n/catalog.ts`
- `tests/clientTenantSafety.test.ts`
- `tests/pilotUiSafety.test.ts`
- `docs/automation-reports/2026-08-25-settings-hub-soft-refresh-fail-closed.md`

## Supersedes

Draft **#165** Settings hub soft-refresh fail-closed invent.

## Verification

- `npm run typecheck`
- Targeted: `clientTenantSafety`, `pilotUiSafety`, `hubLoadState`
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`

## Do not redo

- Claiming Gmail is disconnected solely because Settings soft-refresh failed
- Claiming supplier count is zero solely because Settings soft-refresh failed
- Overlapping Gmail detail soft-refresh / return verification (#163 / #1946 /
  #1947) or POS detail (#164 / #1945)

## Next related

1. Orders hub still falls through `visibleEmailConnection?.status ?? "not_connected"`
   on soft-refresh error (draft **#166**).
2. Founder-hosted Auth redirect / privacy / support / terms URLs.
3. Apple Developer / TestFlight / physical-device QA.
