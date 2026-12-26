# Soft-seq ready: purchase-line inventory links (2026-12-19 02:00Z)

Ready soft-seq cut of alone-OK **#1562** (and draft **#1250**) onto tip **#1729**.

## Stack

- Soft-seq base tip: **#1729** `cursor/mise-purchase-line-browse-soft-seq-ready` @ `4f9668b4`
- Ready branch: `cursor/mise-purchase-line-inventory-link-soft-seq-ready`
- Supersedes: alone-OK **#1562** and draft **#1250** (do not also merge those; close when this merges)

## Change

- Managers verify a purchase-line `normalized_item_key` (optionally supplier-scoped) against a same-tenant inventory item
- Optional CTA applies the newest confirmed invoice unit price onto `estimated_unit_cost`
- Exact normalized-key suggestions only; no fuzzy matching or auto-binding
- Additive RLS select-only `purchase_line_item_links` + SECURITY DEFINER link/revoke/apply RPCs
- Demo/hosted parity, More hub UI (EN/ES/zh-Hans), export/security allowlists
- Migration renamed tip+1: `20261110280000_mise_purchase_line_item_links.sql`

## Recon

- Cherry-pick of `848cdd24` + `8e1e0d90` onto tip `#1729`
- Conflicts resolved by keeping tip rows and adding inventory-link rows/strings in:
  - `app/(tabs)/more.tsx` (purchase-lines + purchase-line-links)
  - `i18n/catalog.ts` (EN/ES/zh-Hans)
  - `scripts/mobile-layout-smoke.mjs`, `scripts/mobile-route-smoke.mjs`
  - `scripts/security-backend.mjs` (storage + purchase_line_item_links)
  - `services/domain/activityEvents.ts` (transfer + link activity types)
- Orthogonal to tip browse UI (#1729), unmatched-credit findings (#1728), and delivery/receipt stack through #1727

## Verification

- Assertion call sites counted from source (`assert.` in the three focused files): **55**
- `npm run typecheck` — passed
- focused domain/demo/migration suites — 11/11
- `npm test` — 895 pass / 0 fail / 7 cancelled (pre-existing `withTimeout` parent cancels in `recalculationCycles`)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Paths

- `app/(tabs)/more.tsx`
- `app/more/purchase-line-links.tsx`
- `i18n/catalog.ts`
- `scripts/mobile-layout-smoke.mjs`
- `scripts/mobile-route-smoke.mjs`
- `scripts/security-backend.mjs`
- `services/application/purchaseLineItemLinks.ts`
- `services/demo/replaceableDemoData.ts`
- `services/domain/activityEvents.ts`
- `services/domain/purchaseLineItemLinks.ts`
- `services/miseService.ts`
- `services/repositories/demoRepository.ts`
- `services/repositories/repositoryContracts.ts`
- `services/repositories/supabaseRepository.ts`
- `supabase/functions/export-restaurant-data/index.ts`
- `supabase/migrations/20261110280000_mise_purchase_line_item_links.sql`
- `supabase/tests/database/purchase_line_item_links.test.sql`
- `supabase/tests/database/tenant_isolation.test.sql`
- `tests/purchaseLineItemLinks.test.ts`
- `tests/purchaseLineItemLinksDemo.test.ts`
- `tests/purchaseLineItemLinksMigration.test.ts`
- `docs/automation-reports/2026-11-11-purchase-line-inventory-links.md`
- `docs/automation-reports/2026-12-19-purchase-line-inventory-link-soft-seq-ready.md`
