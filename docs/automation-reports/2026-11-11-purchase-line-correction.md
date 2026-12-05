# Purchase-line correction UI (ready re-cut 2026-12-05)

## Summary

Ready re-cut of draft **#1253** onto current `origin/main` @ `78da7376`.

MISE-004C already exposes `public.supersede_purchase_line` / `correctPurchaseLine`,
but operators had no screen to append a correction. Wrong invoice quantities or
prices therefore stayed current unless a developer called the RPC.

## Change

- More hub row → `/more/purchase-line-correction`
- Presentation helpers list current lines, prefill drafts, reject no-op /
  invalid corrections, and lock document identity / line type / line index
- Manager-gated form submits through `correctPurchaseLine`; staff stays view-only
- EN / ES / zh-Hans copy, hub readiness / tenant-safety consumers, route smoke

No migration. Reuses existing application/repository supersession paths.

## Alone-OK

Complementary to #1238/#1561 browse, #1251/#1563 manual entry, #1250/#1562
inventory links, #1252 item-key aliases, and #415/#398 ingest guards. No
migration. Does not touch receive, FEFO, waste, or purchase-authority stacks.
Sequenced **after** browse (#1561), inventory-link (#1562), and manual entry
(#1563) in the purchase-line operator tip merge order.

Close #1253 when this lands.

## Out of scope

- Demo purchase-line seed (#1254)
- Orders/Ask spend surfaces (#1255/#1256)
- Attach / alias tips (#1257/#1252)
- Invoice PDF / email parsing (MISE-006)

## Verification

- `npm run typecheck`
- focused `tests/purchaseLineCorrection.test.ts` (+ hub/tenant safety)
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
