# Manual purchase-line entry (ready re-cut 2026-12-05)

## Summary

Ready re-cut of draft **#1251** onto current `origin/main` @ `78da7376`.

MISE-004C already exposes `ingest_purchase_lines` / demo ingest with manager
authority, durable supplier fail-closed checks, idempotent document positions,
and append-only history. Operators still had no write UI on main, so browse
(#1238/#1561) and item-link (#1250/#1562) surfaces stay empty in production
without a parser or MISE-006.

## Change

- More → **Record invoice lines** (`app/more/purchase-line-entry.tsx`)
- Presentation builder `services/presentation/purchaseLineEntry.ts`
- EN / ES / zh-Hans copy
- Route/layout smoke registration
- Hub readiness + tenant-safety consumers

No migration. Reuses existing application/repository ingest paths.

## Alone-OK

Does not overlap #1238/#1561 (read-only browse), #1250/#1562 (links after lines
exist), #397 (schema), #415/#398 (ingest bounds/dates), receive stacks, FEFO, or
ASCII-C padders. Sequenced **after** browse (#1561) and inventory-link (#1562)
in the purchase-line operator tip merge order.

Close #1251 when this lands.

## Out of scope

- Invoice PDF / email parsing (MISE-006)
- Purchase-line correction / supersession UI (#1253)
- Demo purchase-line seed (#1254)
- Orders/Ask spend surfaces (#1255/#1256)
- Attach / alias tips (#1257/#1252)

## Verification

- `npm run typecheck`
- Focused `tests/purchaseLineEntry.test.ts` (+ hub/tenant safety)
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
