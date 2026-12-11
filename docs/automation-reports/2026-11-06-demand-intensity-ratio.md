# Demand intensity ratio on inventory predictions

Date: 2026-11-06  
Ready-cut: 2026-12-11  
Branch: `cursor/mise-demand-intensity-ratio-ready`  
Draft tip: #1130 (`cursor/mise-demand-intensity-ratio-main`)  
Ready PR: pending

## Summary

Inventory predictions already classify demand as rising, falling, normal, or
learning. Operators still could not scan how hot today's mapped POS demand is
relative to the usual baseline. This tip adds `demandIntensityRatio` that
surfaces today's mapped usage ÷ baseline as a structured fact beside coverage,
with localized EN / ES / zh-Hans copy on Inventory detail.

Soft-seq stacked on ready **#1691** (suggested order quantity fact, which already
includes #1690 expected near-term usage) because all three tips touch Inventory
detail, catalog copy, prediction types, and `buildInventoryPrediction`.

## Behavior

- `computeDemandIntensityRatio` returns today's mapped usage divided by baseline,
  rounded to two decimals.
- Contaminated projections and missing positive baselines stay `null` rather
  than inventing intensity from a single day alone.
- A cold day with zero mapped sales against a positive baseline is a real `0`.
- Threshold constants stay aligned with existing `demandTrend` cutoffs
  (rising above 1.15, falling below 0.8).
- Inventory detail keeps the #1690 expected near-term usage and #1691 suggested
  order facts and adds this demand-intensity fact beside them.

## Soft-seq

Preferred merge: land after or with **#1691**. This branch includes #1691 then
applies #1130 with all Inventory-detail facts reconciled. Close draft **#1130**
when merged. Do not also merge #1130 independently after this lands.

## Non-goals

- No migration.
- Does not change purchase authority, supplier send, or Home approval confidence.
- Does not invent order quantity, order-by date, stockout, waste risk, forecast
  confidence, baseline/mapped usage amounts, or history sample days (those remain
  in open tips #1131–#1133 and related drafts).

## Verification

- `npm run typecheck`
- Focused `tests/demandIntensityRatio.test.ts` (+ stacked expectedNearTermUsage /
  suggestedOrderQuantityFact)
- `npm test` (697 pass / 0 fail)
- `npm run security:static` / `security:backend` / `design:static`
