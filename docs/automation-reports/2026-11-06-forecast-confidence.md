# Forecast confidence fact (2026-12-11 ready cut)

Ready PR: https://github.com/RAWCoder123/Mise/pull/1696
Ready PR branch: `cursor/mise-forecast-confidence-soft-seq-ready`
Draft tip: https://github.com/RAWCoder123/Mise/pull/1126
Supersedes alone-OK ready https://github.com/RAWCoder123/Mise/pull/1600 (do not also merge #1600)

## Summary

Inventory predictions already carried prose confidence copy. Operators still
could not see a structured confidence level beside coverage. This tip adds a
deterministic 0–1 `forecastConfidence` derived from demand-history evidence and
verified-count freshness, surfaces it on Inventory detail in EN / ES / zh-Hans,
and keeps contaminated projections null rather than inventing a score.

## Soft-seq

Stacked on ready **#1695** (history sample days, which already includes #1694
mapped today usage, #1693 baseline daily usage, #1692 demand intensity, #1691
suggested order quantity, and #1690 expected near-term usage) because all seven
tips share Inventory detail, catalog copy, prediction types, and
`buildInventoryPrediction`. This branch includes #1695 then applies draft
**#1126** with all facts reconciled.

## Behavior

- `computeForecastConfidence` mixes history source / sample days, count age, and
  temporal authority into a capped score (ceiling 0.92).
- Urgency (Critical/Low) does not inflate confidence — confidence stays distinct
  from "act soon."
- Contaminated projections return `null`.
- Inventory detail shows a percent fact and a localized explanation when the
  score is present.

## Ownership

Owns only the scannable forecast-confidence fact and its inventory-detail
presentation. Leaves Home `recommendationConfidence` reuse, purchase authority,
and storage/transfer alone.

## Non-goals

- No migration.
- Does not change purchase authority, supplier send, or Home approval confidence.
- Does not invent lead time, MOQ, shelf life, order-by date, stockout date, or
  stockout probability (those remain in open tips #1116–#1125).
- Storage/transfer (#1100) and contested receive stacks.

## Verification

- `npm run typecheck`
- Focused prediction-fact suites including `tests/forecastConfidence.test.ts`
- `npm test`
- `npm run security:static` / `security:backend` / `design:static`

## Classification

Controlled pilot-ready explainability tip. Not App Store submission-ready.
