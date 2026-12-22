# Soft-seq ready: purchase-line correction (2026-12-19 03:00Z)

Ready soft-seq cut of alone-OK **#1564** (and draft **#1253**) onto tip **#1731**.

## Stack

- Soft-seq base tip: **#1731** `cursor/mise-purchase-line-manual-entry-soft-seq-ready` @ `9377b39f`
- Ready branch: `cursor/mise-purchase-line-correction-soft-seq-ready`
- Supersedes: alone-OK **#1564** and draft **#1253** (do not also merge those; close when this merges)

## Change

- Adds More → **Correct invoice lines** so managers can append a superseding purchase line through the existing `correctPurchaseLine` / `supersede_purchase_line` path
- Presentation helpers list only current lines, prefill drafts, reject no-op / invalid corrections, and lock document identity fields
- Staff can open the screen read-only; owners/admins/managers correct lines
- Demo/hosted parity; EN/ES/zh-Hans; route/layout smoke and hub readiness guards
- No new migration (uses existing supersede RPC)

## Recon

- Cherry-pick of `5994a9aa` + `7e697f1e` onto tip `#1731`
- Conflicts resolved by keeping tip browse/entry/link rows and adding correction rows/strings/tests in:
  - `app/(tabs)/more.tsx`, `app/_layout.tsx`
  - `i18n/catalog.ts` (EN/ES/zh-Hans)
  - `scripts/mobile-layout-smoke.mjs`, `scripts/mobile-route-smoke.mjs`
  - `tests/clientTenantSafety.test.ts`, `tests/hubLoadState.test.ts`
- Orthogonal to tip manual entry (#1731), inventory links (#1730), and browse (#1729)

## Verification

- Assertion call sites counted from source (`assert.` in `tests/purchaseLineCorrection.test.ts`): **45**
- Focused node:test suites (`purchaseLineCorrection`, `clientTenantSafety`, `hubLoadState`) — 14/14
- `npm run typecheck` — passed
- `npm test` — 907 pass / 0 fail / 7 cancelled (pre-existing `withTimeout` parent cancels in `recalculationCycles`)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Paths

- `app/(tabs)/more.tsx`
- `app/_layout.tsx`
- `app/more/purchase-line-correction.tsx`
- `i18n/catalog.ts`
- `scripts/mobile-layout-smoke.mjs`
- `scripts/mobile-route-smoke.mjs`
- `services/presentation/purchaseLineCorrection.ts`
- `tests/clientTenantSafety.test.ts`
- `tests/hubLoadState.test.ts`
- `tests/purchaseLineCorrection.test.ts`
- `docs/automation-reports/2026-11-11-purchase-line-correction.md`
- `docs/automation-reports/2026-12-19-purchase-line-correction-soft-seq-ready.md`
