# Privacy URL HTTPS fail-closed scaffolding

Date: 2026-08-28  
Soft-seq ready cut: 2026-12-31 14:00Z  
Branch: `cursor/mise-privacy-url-fail-closed-soft-seq-ready`  
Stacked on tip: `#1957` Terms URL scaffolding soft-seq (`df1c7db3`)  
Supersedes draft: `#227` (`cursor/mise-privacy-url-fail-closed`)

## Problem

`/settings/privacy` hard-coded `https://getmise.app/privacy` and always offered an
Open URL action. That destination is not yet hosted, so the button could open a
dead or misleading public address. Terms scaffolding already used an HTTPS-only
env gate on tip; privacy did not.

## Change

- `PublicAppConfig.privacyUrl` from `EXPO_PUBLIC_PRIVACY_URL` via shared tip
  `normalizeOptionalHttpsUrl` (HTTPS only; http/ftp/malformed → null)
- Keeps tip `termsUrl` / `EXPO_PUBLIC_TERMS_URL` alongside privacy
- Privacy screen fail-closed when unset: missing notice, disabled Open button
- When configured: hosting-pending caution (does not claim the page is live)
- EN / ES / zh-Hans copy updated; hard-coded public privacy URL removed from UI
- `.env.example` + `security-static` allowlist for `EXPO_PUBLIC_PRIVACY_URL`
- Tests: HTTPS fail-closed in `security.test.ts`; store privacy contract updated

## Soft contested (kept from tip)

Inventory/Insights/Orders/Settings/Gmail/POS soft-refresh, inventory
count/detail + Recipes draft preserve, MISE-004B, tip-stack CTS pins,
staff-waste tip + count hubReady gates, tip unlink + POS depletion,
MOQ+safety+delivery triggers, membershipless account deletion, Terms URL
scaffolding.

## Founder still required

- Publish legal privacy HTTPS copy
- Set `EXPO_PUBLIC_PRIVACY_URL` in EAS / env

## Out of scope

- Support URL fail-closed remains draft `#229`
- Support mailto contacts unchanged
- Claiming public privacy hosting is live
