# Invoice-grounded supplier spend trend (ready re-cut 2026-12-05)

## Summary

Ready re-cut of draft **#1255** onto current `origin/main` @ `78da7376`.

Orders hub “Supplier spend” previously charted only estimated sent-order cost
(`recommended_quantity × estimated_unit_cost`). MISE-004C already stores
factual `signed_extended_price` on purchase lines; this tip grounds the chart
on that ledger when enough invoice evidence exists.

## Change

- Domain: `buildInvoiceSupplierSpendTrend` nets current purchase-line signed
  extended prices by transaction date (credits reduce spend); skips superseded
  rows, foreign tenants, and currency mismatches.
- Domain: `resolveSupplierSpendTrend` prefers invoice evidence once ≥2 dated
  buckets exist; otherwise keeps the estimated sent-order series.
- Application: `fetchSupplierSpendTrend` loads purchase lines and returns
  `{ basis, points }`.
- UI/i18n: Orders spend subtitle and accessibility distinguish invoice vs
  estimated basis (EN/ES/ZH). Legacy `orders.spend.subtitle` retained.

## Alone-OK

Complementary consumer of existing ledger reads — not another purchase-line
browse/write tip. Does not overlap #1238/#1561 browse, #1250–#1254/#1562–#1565
entry/correction/seed/link tips, valuation (#1248), pattern advisory (#1249),
or receive/FEFO stacks.

Sequenced **after** #1565 (demo seed) in the purchase-line operator tip merge
order, then #1256 → #1257 → #1252.

Close #1255 when this lands.

## Out of scope

- Ask Mise invoice grounding (#1256)
- Attach / alias tips (#1257/#1252)
- Invoice PDF / email parsing (MISE-006)

## Verification

- Focused `tests/supplierSpend.test.ts` (9 assertion call sites from source)
- `npm run typecheck`
- `npm test`
- `npm run security:static` / `security:backend` / `design:static`
