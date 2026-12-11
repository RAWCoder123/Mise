# Soft-seq ready: inventory shelf life days (2026-12-11)

Date: 2026-12-11
Draft tip: #1117 (`cursor/mise-inventory-shelf-life-days-main`)
Alone-OK ready: #1597 (`cursor/mise-inventory-shelf-life-days-ready`) — superseded by this soft-seq
Ready branch: `cursor/mise-inventory-shelf-life-days-soft-seq-ready`
Soft-seq base: #1711 (`cursor/mise-inventory-lead-time-moq-soft-seq-ready`)

## Summary

Soft-seq ready cut of draft **#1117** onto tip **#1711**. Managers can set
`shelf_life_days` on inventory items. When projected coverage exceeds that shelf
life, Mise surfaces spoilage risk on inventory predictions and waste overstock
insights without inventing lot expiration dates. Defaults of 0 preserve prior
coverage copy and the generic three-day overstock heuristic.

Migration renamed from `20261105180000` to `20261105250000` so it runs after the
tip stack's lead-time/MOQ migration (`20261105240000`). Because this migration
replaces `private.service_update_inventory_and_signals`, the policy allowlist
retains tip `lead_time_days` and `minimum_order_quantity` alongside
`shelf_life_days`.

## Soft-seq recon against tip #1711

- Keep tip prediction facts: baseline usage, near-term usage, suggested order
  quantity fact, demand intensity, mapped today usage, history sample days,
  forecast confidence, waste risk, stockout probability, projected stockout
  date, and suggested order-by date.
- Keep tip lead-time / MOQ inventory detail settings and purchasing policy.
- Keep tip waste-record deeplink, waste-reason picker, staff-waste gating, and
  station put-away stack.
- Keep tip count-session inventory list subtitle copy (EN / ES / zh-Hans).
- Append shelf-life inventory detail settings + field validation keys.
- Coverage label order after acute stockout bands: lead-time risk, then
  shelf-life spoilage, then unusually-high stock.
- Wire shelf-life overstock insights so shelf life of 0 keeps the generic
  three-day heuristic; acute stockout / lead-time recommendations stay ahead of
  spoilage copy.

## Out of scope

- Safety stock (#1118 / #1598)
- Supplier delivery schedule (#1120 / #1602) — migration timestamp conflicts with
  tip `20261105210000` and needs its own rename recon
- Lot dating / receipt expiration (#1237 / #1539)
- Contested receive #670 / #1108–#1109
- Purchase / send authority changes

## Verification

- `npm run typecheck` — passed
- Focused `tests/inventoryShelfLifePolicy.test.ts` — 5/5 (**23** assertion call sites from source); also `inventoryOrderPolicy` + policy-patch tests 14/14 focused
- `npm test` — 801 total / 794 pass / 0 fail / 7 cancelled (inherited)
- `npm run security:static` — passed
- `npm run security:backend` — passed

## Notes

- **Supersedes alone-OK ready #1597** and draft **#1117** — do not also merge
  those after this lands; close them when this PR merges.
- Soft-seq base includes #1711…#1690 tip stack; prefer merge after #1711.
