# Ready PR Purchase-line credit attachments — 2026-12-05 21:00Z

Prior hour ready cut: #1567 Ask Mise invoice purchase evidence. This hour
ready-cuts the next Alone-OK MISE-004C consumer tip in sequence: draft #1257.

## #1568 Allow managers to attach unlinked invoice credits to purchase lines
- Branch: `cursor/mise-purchase-line-credit-attachments-ready` @ `89648255`
- Cherry-pick of #1257 (`fde0559c` → `84e6bff8`) + report retarget
- Additive `purchase_line_credit_attachments` ledger; document-stated
  `credits_line_id` stays immutable; manager attach/revoke RPCs; demo/hosted
  parity; More hub UI (EN/ES/zh-Hans); export/security allowlists;
  domain/demo/migration/pgTAP tests
- Evidence: typecheck; focused 13/13 (assertion call sites from source:
  14+16+36); npm test 689/0/7 cancelled; security static/backend; design static
- Close #1257 when merged
- Merge **after** #1567 (Ask Mise invoice purchase evidence), then before #1252

## Alone-OK

Complementary to browse/links/manual-entry/aliases/correction/seed/spend
grounding. Activity vocabulary includes sibling link/alias event names for
merge-order safety. No FEFO, receive, or purchase-authority changes.

## Suggested merge order (updated)

#1456 → … → #1535 → #1536 → #1537 → #1538 → #1539 → #1540 → #1541 → #1542 →
#1543 → #1544 → **#1550 → #1551 → #1552 → #1546 → #1547 → #1553 → #1554 →
#1545 → #1548 → #1555 → #1549 → #1556 → #1557 → #1558** → **#1559** →
**#1560** → **#1561** → **#1562** → **#1563** → **#1564** → **#1565** →
**#1566** → **#1567** → **this ready cut** → #1252

## Next invent after scout

1. Ready-cut #1252 item-key aliases next
2. FEFO consume tip after #1539 merges; transfer FK after #1100+#1556
3. Status tips stay draft until duals land and a remaining soft-null gap is proven
4. Do not re-invent this ready cut / #1257 or #1567 / #1256

## Do not re-invent

#1257 / this ready cut; #1256 / #1567; #1255 / #1566; #1254 / #1565;
#1253 / #1564; #1251 / #1563; #1250 / #1562; #1238 / #1561; #1258 / #1560;
#362 / #1559; #1272/#1277/#1291/#1259 / #1555–#1558; #396/#1263–#1269/#1273/#1278
/ #1545–#1554; #1270/#1271/#1274/#1275/#1276 / #1540–#1544; #1237 / #1539;
#1261/#1279/#1281 / #1536–#1538; duals through #1535; actor_user_id #1522–#1525;
padded through #1516; purchase-line #1517–#1521; unit aliases; MISE-005B/C/D;
verification #1456; readiness family; itemized returns #357; depletion-skip #359.
