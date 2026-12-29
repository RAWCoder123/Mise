# Soft-seq ready: reject no-op stockouts (2026-12-11)

Date: 2026-12-11
Draft tip: #1240 (`cursor/mise-reject-noop-stockout-main` / related draft branch)
Alone-OK ready: #1592 (`cursor/mise-reject-noop-stockout-ready`) — superseded by this soft-seq
Ready branch: `cursor/mise-reject-noop-stockout-soft-seq-ready`
Soft-seq base: #1714 (`cursor/mise-inventory-on-hand-valuation-soft-seq-ready`)

## Summary

Soft-seq ready cut of draft **#1240** / alone-OK **#1592** onto tip **#1714**.
Stockout ledger rows always post `quantity = 0` and project on-hand to zero. When
native on-hand is already zero, a second stockout only pollutes append-only
history. This tip rejects that no-op at demo settle and via an additive hosted
BEFORE INSERT trigger.

Migration `20261110180000` does not collide with the tip stack (through
`20261105260000` safety stock / valuation).

## Soft-seq recon against tip #1714

- Keep tip prediction facts + order-by / stockout / waste / put-away stack.
- Keep tip lead-time / MOQ / shelf-life / safety-stock inventory detail settings
  and purchasing policy.
- Keep tip on-hand valuation Inventory hub health body.
- Keep tip zero-quantity / far-past / count-session transport reason mappings.
- Map hosted noop-stockout `22023` ahead of tip zero-quantity and generic
  quantity matchers (message does not contain `"zero quantity"`).
- Insert demo `rejectNoOpStockoutReason` settle before `acceptInventoryEvent`.
- Additive migration only — does not redeclare `record_inventory_event`.

## Out of scope

- Supplier delivery schedule (#1120 / #1602) — migration timestamp conflicts with
  tip `20261105210000` and needs its own rename recon
- Lot dating / receipt expiration (#1237 / #1539) near contested receive
- Contested receive #670 / #1108–#1109
- Stockout confirmation UI / structured stockout reason codes
- Purchase / send authority changes

## Verification

- `npm run typecheck` — passed
- Focused stockout/transport/migration tests — 12/12 passed
  (pgTAP plan=6 derived from assertion call sites in
  `supabase/tests/database/inventory_event_noop_stockout.test.sql`)
- `npm test` — 820 total / 813 pass / 0 fail / 7 cancelled (inherited
  `recalculationCycles` timeout cancellations)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Notes

- **Supersedes alone-OK ready #1592** and draft **#1240** — do not also merge
  those after this lands; close them when this PR merges.
- Soft-seq base includes #1714…#1690 tip stack; prefer merge after #1714.
