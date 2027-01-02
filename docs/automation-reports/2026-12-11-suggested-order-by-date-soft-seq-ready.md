# Soft-seq ready: suggested order-by date (2026-12-11)

Date: 2026-12-11
Draft tip: #1123 (`cursor/mise-suggested-order-by-date-main`)
Alone-OK ready: #1603 (`cursor/mise-suggested-order-by-date-ready`) — superseded by this soft-seq
Ready branch: `cursor/mise-suggested-order-by-date-soft-seq-ready`
Soft-seq base: #1709 (`cursor/mise-projected-stockout-date-soft-seq-ready`)

## Summary

Soft-seq ready cut of draft **#1123** onto tip **#1709**. Inventory predictions
already carried coverage, forecast confidence, waste risk, near-term stockout
probability, and projected stockout date; this tip adds a deterministic
`suggestedOrderByDate` and `daysUntilSuggestedOrder` from projected coverage
versus the reorder threshold at the current demand rate, surfaces them on
Inventory detail in EN / ES / zh-Hans, and keeps contaminated / no-demand /
no-order projections null.

Display uses UTC noon + `timeZone: "UTC"` so the calendar key does not shift
when the restaurant timezone is west of UTC (same pattern as #1709).

## Soft-seq recon against tip #1709

- Keep tip prediction facts: baseline daily usage, expected near-term usage,
  suggested order quantity fact, demand intensity, mapped today usage, history
  sample days, forecast confidence, waste risk probability, stockout
  probability, and projected stockout date.
- Keep tip waste-record deeplink, waste-reason picker, staff-waste gating, and
  station put-away stack.
- Append suggested-order-by-date fact + explanation after projected stockout
  date.
- Catalog merges tip fact keys with order-by EN / ES / zh-Hans copy.
- Fixture predictions retain tip fields and set `suggestedOrderByDate` /
  `daysUntilSuggestedOrder` to null where the calendar date is not under test.

## Out of scope

- No migration
- Shelf-life days (#1117 / #1597)
- Safety stock (#1118 / #1598)
- Lead time / MOQ (#1116 / #1606)
- Supplier delivery schedule (#1120 / #1602)
- Contested receive #670 / #1108–#1109

## Verification

- `npm run typecheck` — passed
- `npm test` — 790 total / 783 pass / 0 fail / 7 cancelled (inherited timeout-suite parent cancels)
- Focused `tests/suggestedOrderByDate.test.ts` — 4/4
- `npm run security:static` — passed
- `npm run security:backend` — passed
- Unit coverage: `tests/suggestedOrderByDate.test.ts` (**13** assertion call sites from source)

## Notes

- **Supersedes alone-OK ready #1603** and draft **#1123** — do not also merge
  those after this lands; close them when this PR merges.
- Soft-seq base includes #1709…#1690 tip stack; prefer merge after #1709.
