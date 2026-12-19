# Soft-seq ready: inventory lead time + MOQ (2026-12-11)

Date: 2026-12-11
Draft tip: #1116 (`cursor/mise-inventory-lead-time-moq-main`)
Alone-OK ready: #1606 (`cursor/mise-inventory-lead-time-moq-ready`) — superseded by this soft-seq
Ready branch: `cursor/mise-inventory-lead-time-moq-soft-seq-ready`
Soft-seq base: #1710 (`cursor/mise-suggested-order-by-date-soft-seq-ready`)

## Summary

Soft-seq ready cut of draft **#1116** onto tip **#1710**. Managers can set
supplier `lead_time_days` and `minimum_order_quantity` on inventory items.
Recommendations raise positive shortfalls to MOQ and surface coverage that
cannot survive lead time. Defaults of 0 preserve prior recommendation behavior.

Migration renamed from `20261105170000` to `20261105240000` so it runs after the
tip stack's ledger/waste migrations (`20261105200000`–`20261105230000`).

## Soft-seq recon against tip #1710

- Keep tip prediction facts: baseline usage, near-term usage, suggested order
  quantity fact, demand intensity, mapped today usage, history sample days,
  forecast confidence, waste risk, stockout probability, projected stockout
  date, and suggested order-by date.
- Keep tip waste-record deeplink, waste-reason picker, staff-waste gating, and
  station put-away stack.
- Keep tip count-session inventory list subtitle copy (EN / ES / zh-Hans).
- Append lead-time / MOQ inventory detail settings + field validation keys.
- Wire `applyMinimumOrderQuantity` and lead-time coverage elevation into
  prediction / operational signals without inventing zero-shortfall orders.
- Catalog merges tip fact keys with lead-time / MOQ EN / ES / zh-Hans copy.

## Out of scope

- Shelf-life days (#1117 / #1597)
- Safety stock (#1118 / #1598)
- Supplier delivery schedule (#1120 / #1602) — migration timestamp conflicts with
  tip `20261105210000` and needs its own rename recon
- Contested receive #670 / #1108–#1109
- Purchase / send authority changes

## Verification

- `npm run typecheck` — passed
- Focused `tests/inventoryOrderPolicy.test.ts` — 6/6 (**29** assertion call sites from source)
- `npm test` — 796 total / 789 pass / 0 fail / 7 cancelled (inherited)
- `npm run security:static` — passed
- `npm run security:backend` — passed

## Notes

- **Supersedes alone-OK ready #1606** and draft **#1116** — do not also merge
  those after this lands; close them when this PR merges.
- Soft-seq base includes #1710…#1690 tip stack; prefer merge after #1710.
