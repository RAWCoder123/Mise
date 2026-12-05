# Ready PR Purchase-line item-key aliases — 2026-12-05 21:00Z

Same-hour companion to #1568 credit attachments. Ready-cuts draft #1252, the
next Alone-OK MISE-004C consumer tip after credit attachments in the product
sequence (migration timestamp `20260905120000` still applies before
`20260906120000` regardless of PR merge order).

## #1569 Allow managers to alias purchase-line item keys for unmatched credits
- Branch: `cursor/mise-purchase-line-item-key-aliases-ready` @ `d066b168`
- Cherry-pick of #1252 (`28793ee0` → `305a5b25`) + report retarget
- Additive `purchase_line_item_key_aliases` ledger; one-hop only (no fuzzy,
  stemming, clustering, or transitive chains); manager alias/revoke RPCs;
  `list_purchase_line_net_by_item` applies aliases; demo/hosted parity;
  More hub UI (EN/ES/zh-Hans); export/security allowlists;
  domain/demo/migration/pgTAP tests
- Evidence: typecheck; focused 12/12 (assertion call sites from source:
  15+8+34); npm test 688/0/7 cancelled; security static/backend; design static
- Close #1252 when merged
- Merge **after** #1568 in the ready-cut product sequence (or anytime after
  #1562 inventory links)

## Alone-OK

Complementary to browse/links/manual-entry/credit-attachments/correction/seed/
spend grounding. Activity vocabulary includes sibling link event names for
merge-order safety. No FEFO, receive, or purchase-authority changes.

## Suggested merge order (updated)

… → **#1567** → **#1568** → **this ready cut** (then FEFO/transfer tips as
gated).

## Next invent after scout

1. FEFO consume tip after #1539 merges; transfer FK after #1100+#1556
2. Status tips stay draft until duals land and a remaining soft-null gap is proven
3. Do not re-invent this ready cut / #1252, #1568 / #1257, or #1567 / #1256

## Do not re-invent

#1252 / this ready cut; #1257 / #1568; #1256 / #1567; #1255 / #1566;
#1254 / #1565; #1253 / #1564; #1251 / #1563; #1250 / #1562; #1238 / #1561;
#1258 / #1560; #362 / #1559; and the earlier allowlist / dual / padded queues.
