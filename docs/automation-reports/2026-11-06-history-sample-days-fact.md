# History sample days fact (2026-12-11 ready cut)

Ready PR branch: `cursor/mise-history-sample-days-ready`
Draft tip: https://github.com/RAWCoder123/Mise/pull/1133

## Summary

Inventory detail already buried restaurant demand-memory depth in basis prose
("Based on N recent service days"). Operators scanning the recent-usage fact
grid could not see how many service-day samples backed the recommendation.

This tip adds a deterministic `historySampleDaysFact` on
`InventoryPrediction` and surfaces it on inventory detail in EN / ES /
zh-Hans — only when Mise has `restaurant_history` evidence and the projection
is not contaminated.

## Soft-seq

Stacked on ready **#1694** (mapped today usage, which already includes #1693
baseline daily usage, #1692 demand intensity, #1691 suggested order quantity,
and #1690 expected near-term usage) because all six tips share Inventory
detail, catalog copy, prediction types, and `buildInventoryPrediction`. This
branch includes #1694 then applies draft **#1133** with all facts reconciled.

## Changes

- `services/domain/historySampleDaysFact.ts` — `computeHistorySampleDaysFact`
- `services/domain/miseDomain.ts` — wire fact beside raw `historySampleDays`
- `types/mise.ts` — `historySampleDaysFact: number | null`
- `app/inventory/[id].tsx` — recent-usage fact + explanation
- `i18n/catalog.ts` — EN / ES / zh-Hans copy
- Focused `tests/historySampleDaysFact.test.ts`
- Fixture updates for prediction object literals

## Ownership

Owns only the scannable history-sample-days fact and its inventory-detail
presentation. Leaves forecast confidence (#1126), Home
`recommendationConfidence` reuse, and purchase authority alone.

## Out of scope

- Forecast confidence (#1126)
- Purchase authority / supplier-send
- Storage/transfer (#1100) and contested receive stacks
- Home recommendationConfidence reuse

## Verification

- `npm run typecheck`
- Focused prediction-fact suites including `tests/historySampleDaysFact.test.ts`
  (29/29 with stacked facts)
- `npm test` (705 pass / 0 fail / 7 cancelled — inherited recalculationCycles timer flake)
- `npm run security:static` / `npm run security:backend` / `npm run design:static`

## Classification

Controlled pilot-ready explainability tip. Not App Store submission-ready.
