# Mapped today usage (2026-12-11 ready cut)

Ready PR branch: `cursor/mise-mapped-today-usage-ready`
Draft tip: https://github.com/RAWCoder123/Mise/pull/1132

## Summary

Inventory predictions now expose `mappedTodayUsage` as a structured fact: the
total recipe-mapped POS demand for the operating day, before the count-window
split that zeros `todayDepletion` when a same-day verified count already
absorbed that demand.

## Why

After a midday count, `todayDepletion` correctly stays `0` so Mise does not
double-subtract sales already inside the counted baseline. Without a separate
mapped-today fact, Inventory detail looked like there was no POS use even when
sales had already happened.

Distinct from presentation-only absorbed-POS copy (#318): this tip adds a
domain-level structured quantity operators can read beside coverage and the
blended per-day rate.

## Soft-seq

Stacked on ready **#1693** (baseline daily usage, which already includes #1692
demand intensity, #1691 suggested order quantity, and #1690 expected near-term
usage) because all five tips share Inventory detail, catalog copy, prediction
types, and `buildInventoryPrediction`. This branch includes #1693 then applies
draft **#1132** with all facts reconciled.

## Changes

- `services/domain/mappedTodayUsage.ts` — deterministic hundredths rounding
- `InventoryPrediction.mappedTodayUsage` wired through `buildInventoryPrediction`
- Inventory detail EN / ES / zh-Hans fact + absorbed-demand explanation
- Focused domain tests for rounding, midday absorb, prior-day count, and learning

## Out of scope

- History sample days fact (#1133)
- Depletion rail / hero POS labels owned by #318
- Purchase authority, migrations, Home recommendationConfidence reuse
- Storage/transfer (#1100) and contested receive stacks

## Verification

- `npm run typecheck`
- Focused `tests/mappedTodayUsage.test.ts` plus stacked prediction-fact suites
- `npm test`
- `npm run security:static` / `npm run security:backend` / `npm run design:static`
