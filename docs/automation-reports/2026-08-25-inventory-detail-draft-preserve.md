# Inventory detail soft-refresh fail-closed with settings draft preserve

Date: 2026-12-31 (soft-seq ready-cut of draft #156)

## Problem

Inventory item detail reseeds par/reorder/lead-time/MOQ/shelf-life/safety-stock
from the server on every focus soft-refresh, discarding unsaved manager edits.
Soft-refresh failures also cleared the prior outlook, and draft #156 briefly
flashed a missing-item state by invalidating readiness without entering loading.

## Fix (soft-seq onto tip #1952)

- Restaurant-scoped `hubLoadErrorRestaurantId`; clear only after accepted success
- Soft refresh invalidates readiness, always shows loading, and preserves drafts
- Soft success merges settings via dirty-aware `mergeInventoryDetailSettingsDraft`
  so only operator-edited fields are kept; untouched fields adopt refreshed
  server values
- Soft failure keeps prior outlook/queue/locations/balances and local drafts
- `hasSuccessfullyLoadedRef` + `loadedItemIdRef` prevent failed initial loads
  and item switches from being treated as soft refreshes
- `inFlightLoadRequestIdRef` refuses duplicate Retry loads
- Identity reset is separated from operation-param draft reset; `useFocusEffect`
  owns loads so planning reads are not duplicated (Greptile P2)
- `captureMiseError` only after lifecycle guards
- RetryNotice on hub load failure

## Soft contested (kept tip)

- Inventory / Insights / Orders / Settings / Gmail / POS soft-refresh fail-closed
- Inventory count draft preserve (#1952 / #155)
- Pilot readiness soft-refresh invalidation and tip-stack CTS pins
- Staff-waste tip and count actions remain `hubReady`-gated

## Verification

- `npm run typecheck`
- Focused invent pins (`hubLoadState` / `clientTenantSafety`)
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`

## Out of scope

- Contested receive (#670 / #1108–#1109)
- Leave-alone approval pairing (#1365 / #1366)
- iOS privacy manifests (#1944 / #216)
