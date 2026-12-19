# Ask Mise invoice purchase-line evidence

Date: 2026-11-11 (soft-seq ready cut 2026-12-19)  
Branch: `cursor/mise-ask-mise-invoice-purchase-evidence-soft-seq-ready`  
Soft-seq tip: **#1734** (`cursor/mise-invoice-supplier-spend-soft-seq-ready`)  
Supersedes alone-OK #1567 / draft #1256

## Gap

Ask Mise could answer stock, orders, and sales from the live board, but invoice / supplier-spend questions had no MISE-004C purchase-line grounding. Operators could only see estimated order cost on Orders (#1255 / soft-seq #1734), and Ask Mise risked either silence or invented totals.

## Change

- Pure `buildAskMisePurchaseEvidence` collapses `list_purchase_line_net_by_item` groups into bounded facts (priced groups, single-currency net spend, unmatched credits, top nets).
- Ask Mise gains an `invoices` intent (EN/ES/zh-Hans) classified before prep/`line` and generic order/supplier keywords.
- `/ask-mise` loads purchase-line nets with the board and passes evidence into answers.
- Empty or unpriced ledgers fail closed; multi-currency nets are never combined; sales totals are never used as invoice spend.

## Alone-OK

Complementary to #1734/#1566 (Orders chart), browse/write/link/seed tips, and later attach/alias tips. No migration. Does not mutate purchasing authority.

## Verification

See `docs/automation-reports/2026-12-19-ask-mise-invoice-purchase-evidence-soft-seq-ready.md`.
