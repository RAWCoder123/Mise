# Soft-seq ready: inventory on-hand valuation (2026-12-11)

Date: 2026-12-11
Draft tip: #1248 (`cursor/mise-inventory-on-hand-valuation-main`)
Alone-OK ready: #1596 (`cursor/mise-inventory-on-hand-valuation-ready`) — superseded by this soft-seq
Ready branch: `cursor/mise-inventory-on-hand-valuation-soft-seq-ready`
Soft-seq base: #1713 (`cursor/mise-inventory-safety-stock-soft-seq-ready`)

## Summary

Soft-seq ready cut of draft **#1248** onto tip **#1713**. The Inventory hub health
card appends a deterministic on-hand valuation line from
`current_quantity * estimated_unit_cost` without inventing missing costs. Incomplete
unit-cost setup stays visible; risk / watch / clear copy is preserved.

No migration. Read-only presentation over existing purchase-unit costs.

## Soft-seq recon against tip #1713

- Keep tip prediction facts + order-by / stockout / waste / put-away stack.
- Keep tip lead-time / MOQ / shelf-life / safety-stock inventory detail settings
  and purchasing policy.
- Keep tip staff-waste tip gating and count-session inventory list subtitle copy
  (EN / ES / zh-Hans).
- Append valuation imports + health-body presentation on the Inventory hub.
- Append EN / ES / zh-Hans valuation catalog keys after `inventory.health.clear`.

## Out of scope

- Reject no-op stockout (#1240 / #1592)
- Supplier delivery schedule (#1120 / #1602) — migration timestamp conflicts with
  tip `20261105210000` and needs its own rename recon
- Lot dating / receipt expiration (#1237 / #1539) near contested receive
- Contested receive #670 / #1108–#1109
- Theoretical recipe food cost / purchase-line invoice nets
- Purchase / send authority changes

## Verification

- `npm run typecheck` — passed
- Focused `tests/inventoryValuation.test.ts` — 7/7 (**23** assertion call sites from source)
- `npm test` — 814 total / 807 pass / 0 fail / 7 cancelled (inherited `recalculationCycles` timeout cancellations)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Notes

- **Supersedes alone-OK ready #1596** and draft **#1248** — do not also merge
  those after this lands; close them when this PR merges.
- Soft-seq base includes #1713…#1690 tip stack; prefer merge after #1713.
