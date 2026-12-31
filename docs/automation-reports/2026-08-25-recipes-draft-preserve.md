# Recipes soft-refresh draft preserve (2026-08-25)

## Gap

Operators editing recipe ingredient quantities lost mid-edit drafts whenever
Recipes soft-refreshed: `RecipeRow` reseeds local drafts from `item` on every
summary update, and focus/`scheduleReload` always ran a hard `load()` that set
full-screen loading and wiped interaction state. Soft-refresh failures also did
not distinguish hard vs soft loads for prior baselines.

Builder fields (`newMenuItemName`, `newInventoryItemName`, `newQuantity`) lived
on the parent and survived soft success, but restaurant-switch isolation needed
an explicit hard reset alongside quantity drafts.

## Fix

- `app/settings/recipes.tsx`: lift quantity drafts to parent; soft vs hard load
  via `hasSuccessfullyLoadedRef` (success-only — never mark failed initial loads
  soft); dirty-aware `mergeRecipeQuantityDrafts` against `draftBaselineRef`;
  restaurant-scoped `hubLoadErrorRestaurantId`; `inFlightLoadRequestIdRef` Retry
  gate; soft success/failure preserve drafts; restaurant switch hard-resets
  quantity and builder drafts; invalidate readiness during soft refresh; always
  show loading on soft so empty fallbacks cannot flash; `captureMiseError` after
  lifecycle guards; load `RetryNotice` separate from mutation errors. Keep tip
  unlink + POS depletion diagnostics.
- Soft contested with tip Inventory/Insights/Orders/Settings/Gmail/POS
  soft-refresh fail-closed / inventory count+detail draft preserve / tip-stack
  CTS pins; keep staff-waste tip + count hubReady gates.
- Static pins in `tests/hubLoadState.test.ts` and `tests/clientTenantSafety.test.ts`.

## Verification

- `npm run typecheck`
- focused invent pins + `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`

## Do not redo

- Alone-OK draft **#161** once this soft-seq ready cut merges
- Suppliers/team/order/inventory/autonomy/create-task draft preserve PRs already
  on tip
- Claiming Recipes mapping coverage or unlink workflows beyond draft isolation
