# Baseline daily usage on inventory predictions

Date: 2026-11-06  
Ready-cut: 2026-12-11  
Branch: `cursor/mise-baseline-daily-usage-ready`  
Draft tip: #1131 (`cursor/mise-baseline-daily-usage-main`)  
Ready PR: (opened by automation)

## Summary

Inventory predictions already blend today's mapped POS demand with historical
baseline into `averageDailyUsage`, and open tip #1130 / ready #1692 surfaces
demand intensity as today ÷ baseline. Operators still could not scan the usual
baseline rate itself beside the blended per-day figure. This tip adds
`baselineDailyUsage` as a structured fact on Inventory detail with localized
EN / ES / zh-Hans copy.

Soft-seq stacked on ready **#1692** (demand intensity ratio, which already
includes #1691 suggested order quantity and #1690 expected near-term usage)
because all four tips touch Inventory detail, catalog copy, prediction types,
and `buildInventoryPrediction`.

## Behavior

- `computeBaselineDailyUsage` returns the positive historical (or labeled demo)
  mapped daily rate, rounded to two decimals.
- Contaminated projections and missing positive baselines stay `null` rather
  than inventing a usual rate from a single day alone.
- When today is hotter than history, blended `averageDailyUsage` rises while
  `baselineDailyUsage` stays at the historical rate so intensity and coverage
  remain explainable.
- Inventory detail keeps the #1690 / #1691 / #1692 facts and adds this usual
  baseline fact beside them.

## Soft-seq

Preferred merge: land after or with **#1692**. This branch includes #1692 then
applies #1131 with all Inventory-detail facts reconciled. Close draft **#1131**
when merged. Do not also merge #1131 independently after this lands.

## Non-goals

- No migration.
- Does not change purchase authority, supplier send, or Home approval confidence.
- Does not invent mapped today usage or history sample days (those remain in
  open tips #1132–#1133).

## Verification

- `npm run typecheck`
- Focused `tests/baselineDailyUsage.test.ts` (+ stacked expectedNearTermUsage /
  suggestedOrderQuantityFact / demandIntensityRatio)
- `npm test`
- `npm run security:static` / `security:backend` / `design:static`
