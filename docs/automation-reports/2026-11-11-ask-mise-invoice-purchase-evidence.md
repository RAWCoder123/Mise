# Ask Mise invoice purchase-line evidence (ready re-cut 2026-12-05)

## Summary

Ready re-cut of draft **#1256** onto current `origin/main` @ `78da7376`.

Ask Mise could answer stock, orders, and sales from the live board, but
invoice / supplier-spend questions had no MISE-004C purchase-line grounding.
Operators could only see estimated order cost on Orders (#1255 / #1566
separately), and Ask Mise risked either silence or invented totals.

## Change

- Pure `buildAskMisePurchaseEvidence` collapses `list_purchase_line_net_by_item`
  groups into bounded facts (priced groups, single-currency net spend,
  unmatched credits, top nets).
- Ask Mise gains an `invoices` intent (EN/ES/zh-Hans) classified before
  prep/`line` and generic order/supplier keywords.
- `/ask-mise` loads purchase-line nets with the board and passes evidence into
  answers.
- Empty or unpriced ledgers fail closed; multi-currency nets are never
  combined; sales totals are never used as invoice spend.

## Alone-OK

Complementary consumer of existing ledger reads — not another purchase-line
browse/write tip. Complementary to #1255/#1566 (Orders chart), #1238/#1561
(browse UI), #1250–#1254/#1562–#1565 (ledger write/link/seed stack), and
#1252/#1257 (alias/attach tips). No migration. Does not mutate purchasing
authority.

Sequenced **after** #1566 (Orders invoice spend) in the purchase-line operator
tip merge order, then #1257 → #1252.

Close #1256 when this lands.

## Out of scope

- Orders supplier spend chart (#1255 / #1566)
- Credit attach / item-key aliases (#1257 / #1252)
- Invoice PDF / email parsing (MISE-006)

## Verification

- Focused `tests/askMisePurchaseEvidence.test.ts` (assertion call sites from source)
- `npm run typecheck`
- `npm test`
- `npm run security:static` / `security:backend` / `design:static`
