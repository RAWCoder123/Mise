# Forecast confidence on inventory predictions

Date: 2026-12-07  
Branch: `cursor/mise-forecast-confidence-ready`  
Ready-cut of draft: https://github.com/RAWCoder123/Mise/pull/1126

## Summary

Inventory predictions already carried prose confidence copy. Operators still
could not see a structured confidence level beside coverage. This tip adds a
deterministic 0–1 `forecastConfidence` derived from demand-history evidence and
verified-count freshness, surfaces it on Inventory detail in EN / ES / zh-Hans,
and keeps contaminated projections null rather than inventing a score.

## Behavior

- `computeForecastConfidence` mixes history source / sample days, count age, and
  temporal authority into a capped score (ceiling 0.92).
- Urgency (Critical/Low) does not inflate confidence — confidence stays distinct
  from "act soon."
- Contaminated projections return `null`.
- Inventory detail shows a percent fact and a localized explanation when the
  score is present.

## Non-goals

- No migration.
- Does not change purchase authority, supplier send, or Home approval confidence.
- Does not invent lead time, MOQ, shelf life, order-by date, stockout date, or
  stockout probability (those remain in open tips unless already ready-cut).

## Verification

- `npm run typecheck`: passed
- Focused `tests/forecastConfidence.test.ts`: 5/5
- Assertion call sites in focused test source: **14**
- `npm test`: 688 total / 681 passed / 0 failed / 7 cancelled (inherited recalculationCycles)
- `npm run security:static` / `security:backend` / `design:static`: passed
