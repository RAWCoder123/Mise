# Suggested order quantity fact on inventory predictions

Date: 2026-11-06  
Ready-cut: 2026-12-10  
Branch: `cursor/mise-suggested-order-quantity-fact-ready`  
Draft tip: #1129 (`cursor/mise-suggested-order-quantity-fact-main`)  
Ready PR: (filled after open)

## Summary

Inventory predictions already computed `suggestedOrderQuantity` for recommendation
prose and purchase inserts. Operators still could not scan a structured order size
beside coverage. This tip adds `suggestedOrderQuantityFact` that surfaces the same
quantity only when Mise is recommending a buy (Critical/Low) and the projection is
not contaminated, with localized EN / ES / zh-Hans copy on Inventory detail.

Soft-seq stacked on ready **#1690** (expected near-term usage) because both tips
touch Inventory detail, catalog copy, prediction types, and `buildInventoryPrediction`.

## Behavior

- `computeSuggestedOrderQuantityFact` returns the planning quantity for Critical/Low
  with a positive `suggestedOrderQuantity`.
- Contaminated projections, Watch/Good coverage, and non-positive quantities stay
  `null` rather than inventing a buy size.
- The fact matches `suggestedOrderQuantity` so later pack-rounding or learned-quantity
  tips that refine that field stay coherent with the detail surface.
- Inventory detail keeps the #1690 expected near-term usage fact and adds this
  suggested-order fact beside it.

## Soft-seq

Preferred merge: land after or with **#1690**. This branch includes #1690 then applies
#1129 with both Inventory-detail facts reconciled. Close draft **#1129** when merged.
Do not also merge #1129 independently after this lands.

## Non-goals

- No migration.
- Does not change purchase authority, supplier send, or Home approval confidence.
- Does not invent lead time, MOQ, shelf life, order-by date, stockout, waste risk,
  forecast confidence, demand intensity, baseline/mapped usage, or history sample
  days (those remain in open tips #1116–#1127 and #1130–#1133).

## Verification

- `npm run typecheck`
- Focused `tests/suggestedOrderQuantityFact.test.ts`
- `npm test`
- `npm run security:static` / `security:backend` / `design:static`
