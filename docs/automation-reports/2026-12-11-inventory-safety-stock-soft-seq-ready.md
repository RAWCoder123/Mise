# Soft-seq ready: inventory safety stock (2026-12-11)

Date: 2026-12-11
Draft tip: #1118 (`cursor/mise-inventory-safety-stock-main`)
Alone-OK ready: #1598 (`cursor/mise-inventory-safety-stock-ready`) — superseded by this soft-seq
Ready branch: `cursor/mise-inventory-safety-stock-soft-seq-ready`
Soft-seq base: #1712 (`cursor/mise-inventory-shelf-life-days-soft-seq-ready`)

## Summary

Soft-seq ready cut of draft **#1118** onto tip **#1712**. Managers can set
`safety_stock` on inventory items. When projected on-hand falls at or below a
binding safety buffer (`max(reorder_threshold, safety_stock)`), Mise raises
Low/reorder signals and safety-stock copy without inventing orders when stock is
healthy or changing purchase/send authority. Suggested quantities still restore
to par.

Migration renamed from `20261105190000` to `20261105260000` so it runs after the
tip stack's shelf-life migration (`20261105250000`). Because this migration
replaces `private.service_update_inventory_and_signals`, the policy allowlist
retains tip `lead_time_days`, `minimum_order_quantity`, and `shelf_life_days`
alongside `safety_stock`.

## Soft-seq recon against tip #1712

- Keep tip prediction facts: baseline usage, near-term usage, suggested order
  quantity fact, demand intensity, mapped today usage, history sample days,
  forecast confidence, waste risk, stockout probability, projected stockout
  date, and suggested order-by date.
- Keep tip lead-time / MOQ / shelf-life inventory detail settings and purchasing
  policy.
- Keep tip waste-record deeplink, waste-reason picker, staff-waste gating, and
  station put-away stack.
- Keep tip count-session inventory list subtitle copy (EN / ES / zh-Hans).
- Append safety-stock inventory detail settings + field validation keys.
- Coverage label order after acute stockout bands: safety stock, then lead-time
  risk, then shelf-life spoilage, then unusually-high stock.
- Recommendation / insight copy prefers binding safety-stock reasons ahead of
  lead-time reasons; MOQ still raises positive shortfalls only.

## Out of scope

- Supplier delivery schedule (#1120 / #1602) — migration timestamp conflicts with
  tip `20261105210000` and needs its own rename recon
- Lot dating / receipt expiration (#1237 / #1539)
- Contested receive #670 / #1108–#1109
- On-hand valuation (#1248 / #1596)
- Reject no-op stockout (#1240 / #1592)
- Purchase / send authority changes

## Verification

- `npm run typecheck` — passed
- Focused `tests/inventorySafetyStockPolicy.test.ts` — 6/6 (**28** assertion call sites from source); also policy-patch tests 3/3 focused
- `npm test` — 807 total / 800 pass / 0 fail / 7 cancelled (inherited)
- `npm run security:static` — passed
- `npm run security:backend` — passed

## Notes

- **Supersedes alone-OK ready #1598** and draft **#1118** — do not also merge
  those after this lands; close them when this PR merges.
- Soft-seq base includes #1712…#1690 tip stack; prefer merge after #1712.
