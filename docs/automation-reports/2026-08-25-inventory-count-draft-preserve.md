# Inventory count soft-refresh fail-closed with draft preserve

Date: 2026-12-31 (soft-seq ready-cut of draft #155; supersedes draft #152)

## Problem

Inventory count sessions conflated hub-load failures with mutation errors, so a
failed save locked the hub as if restaurant proof failed. Soft-refresh success
also reseeding line drafts discarded unsaved operator counts/notes, and draft
#152 cleared drafts on soft-refresh failure.

## Fix (soft-seq onto tip #1951)

- Restaurant-scoped `hubLoadErrorRestaurantId`; clear only after accepted success
- Split mutation `error` (StatusNotice) from hub load RetryNotice
- Soft refresh invalidates readiness, shows loading, and preserves drafts
- Same-session soft-refresh success merges via dirty-aware
  `mergeInventoryCountDraftMaps(previous, baseline, lines)` so only operator-edited
  fields are kept; untouched fields adopt refreshed server values
- `hasSuccessfullyLoadedRef` prevents failed initial loads from being treated as
  soft refreshes; Retry refuses duplicate in-flight loads
- Mutations update local detail/drafts but claim readiness only when no load is
  in flight (`inFlightLoadRequestIdRef` / `claimMutationReadiness`)
- Approve/cancel gated through `approveEditable` (`hubReady`)
- `captureMiseError` only after lifecycle guards

## Soft contested (kept tip)

- Inventory / Insights / Orders / Settings / Gmail / POS soft-refresh fail-closed
- Pilot readiness soft-refresh invalidation and tip-stack CTS pins
- Staff-waste tip and count actions remain `hubReady`-gated

## Verification

- `npm run typecheck`
- Focused invent pins (`inventoryCountSessions` / `hubLoadState` / `clientTenantSafety`)
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`

## Out of scope

- Inventory detail draft preserve (#156)
- Contested receive (#670 / #1108–#1109)
- Leave-alone approval pairing (#1365 / #1366)
