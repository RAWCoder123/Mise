# Inventory soft-refresh fail-closed (soft-seq ready cut)

Branch: `cursor/mise-inventory-soft-refresh-fail-closed-soft-seq-ready`  
Stacked on tip: `cursor/mise-insights-soft-refresh-fail-closed-soft-seq-ready` (`f714783e`)  
Supersedes draft: `#168` / `cursor/mise-inventory-soft-refresh-fail-closed`

## Gap

Inventory already gated outlook rows and count actions through
`resolveRestaurantScopedHubLoadState`, so soft-refresh failures hid stock cards
and health totals. The expanded stock browser still claimed
`inventory.emptyMatches` whenever the cleared outlook list was empty, including
after a load error while search/filter drafts remained open. That presented a
blank filtered list as “no matching stock” next to RetryNotice.

On tip, Inventory also still cleared a boolean load error at retry start, so an
in-flight retry could briefly look ready while retained authority made the hub
appear available again before success.

## Fix

- Replace boolean `error` with restaurant-scoped `hubLoadErrorRestaurantId`.
- Clear the scoped error only after an accepted success; restaurant switch still
  clears it. Do not clear at load start (Greptile P1 soft-refresh fail-closed).
- Capture load failures with `captureMiseError` only after lifecycle guards.
- Treat `hubLoadState === "error"` as `hubUnavailable`.
- Show dedicated unavailable copy for the stock-browser empty state on soft-refresh failure.
- Keep true “no matches” copy only when the hub is ready.
- Preserve search query and stock filter drafts across soft-refresh; restaurant
  switch still clears them.
- Keep tip contested paths: staff-waste tip and count actions stay `hubReady`-gated;
  valuation / outlook groups continue to use cleared `visibleOutlooks`.

## Paths

- `app/(tabs)/inventory.tsx`
- `i18n/catalog.ts` (EN / ES / zh-Hans)
- `tests/clientTenantSafety.test.ts`
- `tests/hubLoadState.test.ts`
- `tests/pilotUiSafety.test.ts`
- `docs/automation-reports/2026-08-25-inventory-soft-refresh-fail-closed.md`

## Soft contested (keep tip)

- Insights / Orders / Settings / Gmail / POS soft-refresh fail-closed invents
- Pilot readiness soft-refresh invalidation and OrdersPilotReadinessNotice
- Tip-stack CTS / pilotUiSafety soft-refresh pins
- Inventory staff-waste tip and count session resume/start gates

## Out of scope

- Inventory count / detail draft preserve (#155–#156)
- Contested receive flows (#670 / #1108–#1109)
- Leave-alone approval pairing (#1365 / #1366)
- Server-side readiness revalidation (Codex / migrations)
