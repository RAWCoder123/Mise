# Soft-seq ready: purchase-line manual entry (2026-12-19 03:00Z)

Ready soft-seq cut of alone-OK **#1563** (and draft **#1251**) onto tip **#1730**.

## Stack

- Soft-seq base tip: **#1730** `cursor/mise-purchase-line-inventory-link-soft-seq-ready` @ `3fb046b3`
- Ready branch: `cursor/mise-purchase-line-manual-entry-soft-seq-ready`
- Supersedes: alone-OK **#1563** and draft **#1251** (do not also merge those; close when this merges)

## Change

- Adds More → **Record invoice lines** so managers can enter invoice / credit-memo / manual purchase lines into the existing MISE-004C ledger via `ingestPurchaseLines`
- Presentation builder validates document reference, dates, currency, incomplete lines, and credit-only offset IDs before calling the application ingest path
- Staff can open the screen read-only; owners/admins/managers record lines
- Demo/hosted parity through existing ingest; EN/ES/zh-Hans strings; route/layout smoke coverage
- No new migration (uses existing purchase-line ledger RPCs)

## Recon

- Cherry-pick of `e5dada4c` + `86eab7aa` onto tip `#1730`
- Conflicts resolved by keeping tip browse/link rows and adding manual-entry rows/strings in:
  - `app/(tabs)/more.tsx` (purchase-lines + purchase-line-entry + purchase-line-links)
  - `i18n/catalog.ts` (EN/ES/zh-Hans)
  - `scripts/mobile-layout-smoke.mjs`, `scripts/mobile-route-smoke.mjs`
- Orthogonal to tip inventory-link UI (#1730), browse UI (#1729), and delivery/receipt stack through #1728

## Verification

- Assertion call sites counted from source (`assert.` in `tests/purchaseLineEntry.test.ts`): **37**
- Focused node:test suites (`purchaseLineEntry`, `clientTenantSafety`, `hubLoadState`) — 14/14
- `npm run typecheck` — passed
- `npm test` — 901 pass / 0 fail / 7 cancelled (pre-existing `withTimeout` parent cancels in `recalculationCycles`)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Paths

- `app/(tabs)/more.tsx`
- `app/_layout.tsx`
- `app/more/purchase-line-entry.tsx`
- `i18n/catalog.ts`
- `scripts/mobile-layout-smoke.mjs`
- `scripts/mobile-route-smoke.mjs`
- `services/presentation/purchaseLineEntry.ts`
- `tests/clientTenantSafety.test.ts`
- `tests/hubLoadState.test.ts`
- `tests/purchaseLineEntry.test.ts`
- `docs/automation-reports/2026-11-11-purchase-line-manual-entry.md`
- `docs/automation-reports/2026-12-19-purchase-line-manual-entry-soft-seq-ready.md`
