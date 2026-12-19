# Demo purchase-line ledger seed

Date: 2026-12-19  
Branch: `cursor/mise-demo-purchase-line-seed-soft-seq-ready`  
Soft-seq tip base: `cursor/mise-purchase-line-correction-soft-seq-ready` (#1732)  
Alone-OK source: #1565 (`cursor/mise-demo-purchase-line-seed-ready`)

## Gap

MISE-004C landed with empty demo `purchaseLines: []`. Open browse / entry /
correction / alias / link tips therefore had nothing realistic to show in demo
mode unless an operator first typed invoice lines by hand.

## Change

- Soft-seq recon bumps demo schema to **15** (tip already used **14** for
  storage locations / station balances) and seeds five append-only purchase
  lines plus matching `purchase_lines_recorded` activity:
  - Local Produce invoice with two confirmed lines
  - Fresh Poultry invoice with one confirmed line and one unpriced
    `could_not_verify` line (attention activity)
  - Fresh Poultry credit memo whose wording stays unmatched under exact-key
    netting
- Repair fills empty ledgers only when upgrading from `< 15`. Operator ingest
  history and post-15 empty arrays are retained.
- Preserves tip `purchaseLineItemLinks` mirror from inventory-link soft-seq.

## Alone-OK / merge order

Does not touch receive/FEFO stacks. Sequenced after soft-seq correction
(**#1732** / alone-OK #1564). Then invoice spend (#1566), Ask Mise (#1567),
credit attachments (#1568), item-key aliases (#1569), recipe unlink (#1570).

Supersedes alone-OK **#1565** and draft **#1254** (do not also merge those;
close when this soft-seq PR merges).

## Verification

- Focused `tests/demoPurchaseLineSeed.test.ts`
- Related schema pins in demo workflow / supplier-identity / purchase-decision
  memory tests updated to 15
- `npm run typecheck`
- `npm test`
- `npm run security:static` / `security:backend` / `design:static`
