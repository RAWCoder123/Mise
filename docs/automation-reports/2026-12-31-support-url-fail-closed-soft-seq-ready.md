# Soft-seq ready: Support URL fail-closed

Date: 2026-12-31 15:00Z  
Alone-OK / App Store draft superseded: draft **#229** Support URL fail-closed  
Soft-seq ready branch: `cursor/mise-support-url-fail-closed-soft-seq-ready`  
Stacked on tip **#1958** `@ c24fc6d1` (Privacy URL fail-closed)

## Soft contested

Keep tip Inventory/Insights/Orders/Settings/Gmail/POS soft-refresh + inventory
count/detail + Recipes draft preserve / MISE-004B / tip-stack CTS pins /
staff-waste tip + count hubReady gates / tip unlink + POS depletion /
MOQ+safety+delivery triggers / membershipless account deletion / Terms URL
scaffolding / Privacy URL fail-closed.

Overlap paths auto-merged keeping tip `termsUrl` + `privacyUrl` and shared
`normalizeOptionalHttpsUrl`, then adding `supportUrl`.

## Paths

- `lib/appConfig.ts` (`supportUrl` via shared `normalizeOptionalHttpsUrl`)
- `app/settings/support.tsx`
- `i18n/catalog.ts` EN/ES/ZH missing/hosting/open-URL copy
- `scripts/security-static.mjs` allowlist
- `.env.example`
- invent pins in `tests/security.test.ts` + `tests/storePrivacySupport.test.ts`
- `docs/automation-reports/2026-08-28-support-url-fail-closed.md`

## Verification

- `npm run typecheck` passed
- focused invent trio (`storePrivacySupport` + `security` + `localization`): 56/56
- support-URL assert call sites from source: 15
- `npm test`: 1937/1937 (tip #1958 recorded 1936; +1)
- `npm run security:static` passed
- `npm run security:backend` passed
- `npm run design:static` passed

## Suggested merge

… → **#1957** → **#1958** → this PR (close draft **#229** when it merges; do not
also merge #229).

## Next

Soft-seq **#225** hosted password reset onto this tip. Avoid contested receive
#670/#1108–#1109 and leave-alone approval pairing #1365/#1366. Do not re-cut tip
stack through this PR / **#1944**/#216 / Terms #1957 / Privacy #1958 / this
support cut.
