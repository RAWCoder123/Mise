# Suggested inventory order-by date

Date: 2026-12-07
Ready PR: re-cut of draft #1123 onto origin/main
Branch: `cursor/mise-suggested-order-by-date-ready`

## Summary

Inventory predictions now expose a deterministic `suggestedOrderByDate` — the
operating calendar day when projected on-hand would hit the reorder threshold at
the current demand rate. Inventory detail surfaces the date beside coverage so
operators see when to order, not only how much.

## Behavior

- Pure `computeSuggestedOrderByDate` helper (null when contaminated, no demand
  rate, or no positive order quantity)
- `InventoryPrediction.suggestedOrderByDate` + `daysUntilSuggestedOrder`
- Inventory detail fact + localized explanation (EN / ES / zh-Hans)
- Display uses UTC noon + `timeZone: "UTC"` so the calendar key does not shift
  when the restaurant timezone is west of UTC (same pattern as #1599)
- Focused domain + prediction wiring tests
- No migration. Alone-OK on `main` beside open inventory tip stacks.

## Why

Mise already estimated coverage days and suggested order quantity. Operators
still had to mentally convert coverage into a calendar order date. This closes
that gap with explainable arithmetic and without inventing dates when evidence
is missing.

## Out of scope

Lead time / MOQ / safety stock / delivery-schedule policy fields (#1116–#1120 /
ready-cuts #1598/#1602), projected stockout date (#1124 / #1599), expiration-on-
receive, purchase authority changes, migrations.

## Verification

- `npm run typecheck` — passed
- Focused `tests/suggestedOrderByDate.test.ts` — 4/4
- `npm test` — 687 total / 680 pass / 0 fail / 7 cancelled (inherited)
- `npm run security:static` / `security:backend` / `design:static` — passed
- **13** assertion call sites counted from focused test source
