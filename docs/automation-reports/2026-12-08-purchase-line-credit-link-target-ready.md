# Ready cut: purchase-line credit link target evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-purchase-line-credit-link-target-ready`  
Ready re-cut of draft **#1288**

## Gap

`purchase_lines.credits_line_id` can be stamped onto another credit or a
cross-supplier purchase via direct inserts that satisfy only the existing
self/credit-type CHECKs and restaurant FK. Hosted `append_purchase_line`
checks tenant + supplier_scope existence but not `line_type = 'purchase'`.
Netting and unmatched-credit findings then treat that forged link as durable
document evidence.

## Change

- Domain helper `validatePurchaseLineCreditLinkTargetEvidence`
- Additive migration `20261208020000_purchase_line_credit_link_target_evidence.sql`
  (forward-dated past `20261208010000` consistency_flags tip)
- BEFORE INSERT tip reconstructing `coalesce(supplier_id, nil UUID)`
- pgTAP plan=11 from assertion call sites

## Alone-OK

Orthogonal to purchase-line UI stack #1560–#1569, padded-identity ready-cuts
#1518–#1521, inventory ledger provenance #1618–#1619, canonical receipt #1620,
and consistency_flags #1621/#1287. Soft-sequential preferred if another
`purchase_lines` BEFORE INSERT tip merges first. Avoids contested receive
#670/#1108/#1109.

## Close when merged

Close draft **#1288**.
