# POS sale sold_at for count-anchored depletion (ready-cut)

Branch: `cursor/mise-pos-sale-sold-at-ready`
Base: `origin/main` @ `78da7376`
Ready re-cut of draft **#360** (`cursor/mise-pos-sale-sold-at`).

## Problem

POS sales on main are day-resolution only. After a midday verified count,
`dayResolutionConsumptionIsAfterCount` treats **all** same-day mapped sales as
already absorbed — including afternoon sales after the count — so projected
on-hand stops moving until the next day.

Stale open #131 bundled obsolete `last_counted_at` with sold_at and conflicts
with MISE-001 count authority. This slice is sold_at-only.

## Shipped

- Additive `pos_sales.sold_at timestamptz`
- Square `normalizeOrderSales` emits `closed_at` as `sold_at`
- `service_apply_square_sync_result_mise_003a_base` persists/coalesces sold_at
  without regressing the MISE-003A reconcile/authority-window body
- `fetch_planning_sales` preserves today's timed rows (historical complete
  provider identity still aggregates for demand baselines)
- Domain: `saleEffectiveAt` + `isSaleInDepletionWindow` in
  `inventoryCountAuthority`; wired through `buildInventoryPrediction` and
  `calculateOperationalSignals`
- Demo current-day sales carry `sold_at`; rolling date refresh keeps clock time
- Tests: domain midday timed depletion, Square normalizer, migration pin

## Explicit non-goals

- Reintroducing `last_counted_at`
- Cash-only / unitemized Square refunds
- Contested receive/orders stacks
- Changing recommendation quantities from learned purchase patterns

## Follow-ons

- Deploy additive migration before hosted use
- Close #360 (and supersede conflicting #131) when this ready-cut merges
