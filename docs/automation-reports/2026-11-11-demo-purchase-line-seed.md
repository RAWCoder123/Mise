# Demo purchase-line ledger seed (ready re-cut 2026-12-05)

## Summary

Ready re-cut of draft **#1254** onto current `origin/main` @ `78da7376`.

MISE-004C landed with empty demo `purchaseLines: []`. Open browse / entry /
correction / alias / link tips therefore had nothing realistic to show in demo
mode unless an operator first typed invoice lines by hand.

## Change

- Schema version **14** seeds five append-only purchase lines plus matching
  `purchase_lines_recorded` activity:
  - Local Produce invoice with two confirmed lines
  - Fresh Poultry invoice with one confirmed line and one unpriced
    `could_not_verify` line (attention activity)
  - Fresh Poultry credit memo whose wording stays unmatched under exact-key
    netting
- Repair fills empty ledgers only when upgrading from `< 14`. Operator ingest
  history and post-14 empty arrays are retained.

## Alone-OK

Complementary to #1238/#1561 browse, #1251/#1563 manual entry, #1253/#1564
correction, #1250/#1562 inventory links, #1252 item-key aliases, and
#415/#398 ingest guards. Does not touch receive, FEFO, waste, or
purchase-authority stacks.

Sequenced **after** #1564 (correction) in the purchase-line operator tip merge
order, then #1255 → #1256 → #1257 → #1252.

Close #1254 when this lands.

## Out of scope

- Orders/Ask spend surfaces (#1255/#1256)
- Attach / alias tips (#1257/#1252)
- Invoice PDF / email parsing (MISE-006)

## Verification

- Focused `tests/demoPurchaseLineSeed.test.ts` (16 assertion call sites from source)
- Related schema pins in demo workflow / supplier-identity / purchase-decision
  memory tests updated to 14
- `npm run typecheck`
- `npm test`
- `npm run security:static` / `security:backend` / `design:static`
