# Soft-seq ready: stockout probability (2026-12-11)

Date: 2026-12-11
Draft tip: #1125 (`cursor/mise-stockout-probability-main`)
Alone-OK ready: #1607 (`cursor/mise-stockout-probability-ready`) — superseded by this soft-seq
Ready branch: `cursor/mise-stockout-probability-soft-seq-ready`
Soft-seq base: #1707 (`cursor/mise-waste-risk-probability-soft-seq-ready`)

## Summary

Soft-seq ready cut of draft **#1125** onto tip **#1707**. Inventory predictions
already carried coverage, forecast confidence, and waste risk; this tip adds a
deterministic 0–1 `stockoutProbability` from projected coverage versus a
two-service-day near-term horizon, surfaces it on Inventory detail in
EN / ES / zh-Hans, and keeps contaminated / no-demand projections null.

## Soft-seq recon against tip #1707

- Keep tip prediction facts: baseline daily usage, expected near-term usage,
  suggested order quantity fact, demand intensity, mapped today usage, history
  sample days, forecast confidence, and waste risk probability.
- Keep tip waste-record deeplink, waste-reason picker, staff-waste gating, and
  station put-away stack.
- Append stockout-probability fact + explanation after waste risk.
- Catalog merges tip fact keys with stockout-risk EN / ES / zh-Hans copy.
- Fixture predictions retain tip fields and set `stockoutProbability: null`
  where near-term stockout risk is not under test.

## Out of scope

- No migration
- Projected stockout date (#1124 / #1599)
- Suggested order-by date (#1123 / #1603)
- Shelf-life days (#1117 / #1597)
- Safety stock (#1118 / #1598)
- Contested receive #670 / #1108–#1109

## Verification

- `npm run typecheck`
- `npm test` — 774 pass / 0 fail / 7 cancelled (inherited harness timeouts)
- `npm run security:static`
- `npm run security:backend`
- Unit coverage: `tests/stockoutProbability.test.ts`

## Notes

- **Supersedes alone-OK ready #1607** and draft **#1125** — do not also merge
  those after this lands; close them when this PR merges.
- Soft-seq base includes #1707…#1690 tip stack; prefer merge after #1707.
