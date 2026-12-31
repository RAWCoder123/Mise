# Soft-seq: Terms of service URL scaffolding

Date: 2026-12-31 13:00Z

## Stack

- Alone-OK / App Store draft superseded: **#147**
- Soft-seq ready branch: `cursor/mise-terms-url-scaffolding-soft-seq-ready`
- Tip base: **#1956** `@ 493860a7` (membershipless account deletion soft-seq)

## Soft contested

Keep tip Inventory/Insights/Orders/Settings/Gmail/POS soft-refresh fail-closed,
inventory count/detail + Recipes draft preserve, MISE-004B pattern advisory
quantity, tip-stack CTS pins, staff-waste tip + count hubReady gates, tip unlink
+ POS depletion, MOQ/safety-stock/delivery-schedule triggers, and membershipless
account deletion. Overlapping paths (`settings.tsx`, `i18n/catalog.ts`, smoke
scripts, `security-static.mjs`) auto-merged cleanly on cherry-pick.

## Changes

- HTTPS-only `EXPO_PUBLIC_TERMS_URL` via `PublicAppConfig.termsUrl`
  (`normalizeOptionalHttpsUrl` rejects http/ftp/malformed)
- `/settings/terms` fail-closed Open button when URL missing
- Settings Account row + Login / Accept-invite legal links (EN / ES / zh-Hans)
- Security-static allowlist, `.env.example`, route/layout smoke coverage

## Verification

- `npm run typecheck` — passed
- focused invent pins (terms URL + store privacy/support terms scaffolding) —
  green; terms-related assert call sites from source **18**
- `npm test` — **1935/1935** (tip #1956 recorded 1934; +1)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Supersedes

Draft **#147**. Close #147 when this merges; do not also merge #147.

## Suggested merge

… → **#1956** → this PR.

## Founder still required

- Publish legal terms HTTPS copy
- Set `EXPO_PUBLIC_TERMS_URL` in EAS/env
