# Square POS returns (ready-cut 2026-12-07)

Ready re-cut of draft **#357** onto `origin/main` @ `78da7376`.

## Gap
Square order sync ignored `returns[].return_line_items`, and `pos_sales.quantity_sold`
must stay `> 0`, so refunds never reversed inventory depletion or planning demand.

## Slice
- Additive `pos_sales.record_kind` (`sale` | `return`); quantity stays positive
- `normalizeOrderSales` emits return rows with `square_{order}_return_{uid}` ids
- Sync base apply persists `record_kind` (preserves MISE-003A reconcile comment/body)
- `fetch_planning_sales` keeps returns as distinct rows (sale aggregates exclude them)
- Domain/signals use `posSaleQuantityDelta` for signed depletion and demand

## Ready-cut fixes vs #357
- Forward-dated migration to `20261207200000_pos_sale_return_record_kind.sql`
- Restored Edge reconcile comment on Square sync base delete scope

## Non-goals
- Cash-only refunds without itemized return lines (see ready #1559 / draft #362)
- Modifier return deltas
- MOQ / lead_time / expiration invention
- UI for browsing returns
- sold_at same-day depletion window (open ready #1615 / draft #360)

## Proof
- Focused `tests/posSaleReturns.test.ts` + `tests/squareBackend.test.ts`
- `npm run typecheck`
- `npm test`
- `npm run security:static` / `security:backend` / `design:static`
