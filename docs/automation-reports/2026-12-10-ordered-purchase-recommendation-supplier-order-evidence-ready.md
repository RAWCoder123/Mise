# Ready PR: ordered purchase recommendation supplier_order_id evidence INSERT tip

- Date: 2026-12-10 19:00Z cron
- Ready PR branch: `cursor/mise-ordered-purchase-recommendation-supplier-order-evidence-ready`
- Draft closed-when-merged: **#1363**
- Migration: `20261210190000_ordered_purchase_recommendation_supplier_order_evidence.sql`
- Baseline: origin/main `78da7376`

## Gap

`purchase_recommendations.supplier_order_id` is nullable so pending / approved /
dismissed rows can exist before approve links a draft supplier order. Soft
constraints do not require a supplier order when `status = 'ordered'`. Direct
INSERT paths can therefore mint an ordered claim with no durable supplier-order
link. Hosted send writers never INSERT ordered — they UPDATE approved rows that
already carry `supplier_order_id`.

## Change

- Domain: `validateOrderedPurchaseRecommendationSupplierOrderEvidence` → `missing_supplier_order_id`
- Additive BEFORE INSERT tip only (no NOT NULL / ordered-implies-order CHECK)
- Exception: `Ordered purchase recommendation supplier order is required`
- pgTAP plan=8 (null ordered reject, linked ordered accept, pending/approved/
  dismissed accept, send UPDATE path, linked ordered verification)
- No fixture patches (no ordered INSERT fixtures on main; send writers UPDATE)

## Soft-seq

Superseded for merge by soft-seq ready cut stacked on tip **#1771**:
`cursor/mise-ordered-purchase-recommendation-supplier-order-evidence-soft-seq-ready`
(report `2026-12-20-ordered-purchase-recommendation-supplier-order-evidence-soft-seq-ready.md`).
Do not also merge this alone-OK branch once the soft-seq PR lands.

Alone-OK vs tip stacks through #1686 / #1771. Does not re-open the rejected
approved-without-supplier_order_id tip. Soft contested merge: none.

Leaves alone:

- pending / approved / dismissed inserts without `supplier_order_id`
- send UPDATEs into ordered on already-linked approved rows
- approval_authority / approval_evaluated_at pairing (#1365 / #1366)
- supplier_orders sent/completed actor/time tips (#1318 / #1319 / #1640 / #1641)

## Verification

- `npm run typecheck`
- focused suite 4/4
- `npm test` (1058 pass / 0 fail / 7 cancelled on soft-seq tip)
- `npm run security:static` / `security:backend` / `design:static`
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=8)
