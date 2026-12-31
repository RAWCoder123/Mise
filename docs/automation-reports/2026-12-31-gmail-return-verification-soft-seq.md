# Soft-seq: Gmail return verification lifecycle

Date: 2026-12-31  
Stacked on tip: `#1946` / `cursor/mise-gmail-soft-refresh-fail-closed-soft-seq-ready` `@ 90170d8a`  
Source invent: draft `#163` deferred return-verification lifecycle (not the soft-refresh invent already cut as `#1946`)

## Problem

`gmail=connected` from the OAuth return query was treated as connection authority. Soft-refresh fail-closed already prevents false **Not connected** on read failure, but a success notice could still appear before the active restaurant’s backend connection record was reloaded and verified.

## Invent

Treat the URL query as an untrusted provider result:

1. Pure presentation boundary in `services/presentation/gmailReturnVerification.ts` maps return + hub load state + authoritative status.
2. Settings processes each return once, drops retained authority for a claimed `connected` return, reloads the active restaurant, and shows success only after an accepted `status: "connected"` read.
3. `connection_failed` stays a warning; load errors keep tip fail-closed unavailable + Retry.
4. A-B-A restaurant switches and late connect/disconnect results are rejected via action generation locks.
5. `fetchEmailConnectionState` validates the restaurant id with `requireWorkflowId` before the repository read.
6. EN / ES / zh-Hans copy distinguishes verifying, verified connected, unverified connected-query, and provider failure.

## Soft contested

Kept tip Gmail soft-refresh fail-closed presentation, restaurant-scoped `hubLoadErrorRestaurantId`, Retry that does not clear hub error before a successful reload, demo disclosure, owner read-only notices, AppState soft refresh, and tip-stack client-tenant pins (POS / purchase-line / depletion).

## Verification

- `npm run typecheck`
- focused invent: `gmailReturnVerification` / `gmailClient` / `clientTenantSafety` / `pilotUiSafety` / `hubLoadState`
- `npm test`
- `npm run security:static` / `security:backend` / `design:static`

## Suggested merge

… → `#1946` → this PR. Do not also merge draft `#163` (soft-refresh invent already superseded by `#1946`; return-verification invent superseded by this ready cut).
