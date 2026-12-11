# Soft-seq ready: projected stockout date (2026-12-11)

Date: 2026-12-11
Draft tip: #1124 (`cursor/mise-projected-stockout-date-main`)
Alone-OK ready: #1599 (`cursor/mise-product-overview-6c5e`) — superseded by this soft-seq
Ready branch: `cursor/mise-projected-stockout-date-soft-seq-ready`
Soft-seq base: #1708 (`cursor/mise-stockout-probability-soft-seq-ready`)

## Summary

Soft-seq ready cut of draft **#1124** onto tip **#1708**. Inventory predictions
already carried coverage, forecast confidence, waste risk, and near-term
stockout probability; this tip adds a deterministic `projectedStockoutDate` and
`daysUntilStockout` from projected coverage versus demand rate, surfaces them
on Inventory detail in EN / ES / zh-Hans, and keeps contaminated / no-demand
projections null.

## Soft-seq recon against tip #1708

- Keep tip prediction facts: baseline daily usage, expected near-term usage,
  suggested order quantity fact, demand intensity, mapped today usage, history
  sample days, forecast confidence, waste risk probability, and stockout
  probability.
- Keep tip waste-record deeplink, waste-reason picker, staff-waste gating, and
  station put-away stack.
- Append projected-stockout-date fact + explanation after stockout probability.
- Catalog merges tip fact keys with stockout-date EN / ES / zh-Hans copy.
- Fixture predictions retain tip fields and set `projectedStockoutDate` /
  `daysUntilStockout` to null where the calendar date is not under test.

## Out of scope

- No migration
- Suggested order-by date (#1123 / #1603)
- Shelf-life days (#1117 / #1597)
- Safety stock (#1118 / #1598)
- Contested receive #670 / #1108–#1109

## Verification

- `npm run typecheck` — passed
- `npm test` — 786 pass / 0 fail / 0 cancelled
- `npm run security:static` — passed
- `npm run security:backend` — passed
- Unit coverage: `tests/projectedStockoutDate.test.ts` (**14** assertion call sites from source)

## Notes

- **Supersedes alone-OK ready #1599** and draft **#1124** — do not also merge
  those after this lands; close them when this PR merges.
- Soft-seq base includes #1708…#1690 tip stack; prefer merge after #1708.
