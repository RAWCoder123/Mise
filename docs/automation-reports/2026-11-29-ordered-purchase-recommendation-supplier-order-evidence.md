# Ordered purchase recommendation supplier_order_id evidence

- Date: 2026-11-29
- Baseline: origin/main `78da7376`
- Branch: `cursor/mise-ordered-purchase-recommendation-supplier-order-evidence-main`

## Gap

`purchase_recommendations.supplier_order_id` is nullable so pending / approved /
dismissed rows can exist before approve links a draft supplier order. Soft
constraints do not require a supplier order when `status = 'ordered'`. Direct
INSERT paths can therefore mint an ordered claim with no durable supplier-order
link. Hosted send writers never INSERT ordered — they UPDATE approved rows that
already carry `supplier_order_id`.

## Change

- Domain validator `validateOrderedPurchaseRecommendationSupplierOrderEvidence`
  → `missing_supplier_order_id`
- Additive BEFORE INSERT tip only
- Exception: `Ordered purchase recommendation supplier order is required`
- pgTAP plan=8 (null ordered reject, linked ordered accept, pending/approved/
  dismissed accept, send UPDATE path, linked ordered verification)
- No fixture patches (no ordered INSERT fixtures on main)

## Alone-OK

Orthogonal to tip stacks `#1263`–`#1362`. Does not re-open the rejected
approved-without-supplier_order_id tip. Soft contested merge: none.

## Verification

- `npm run typecheck` — pass
- focused suite 4/4 — pass
- `npm test` — 680 pass / 0 fail / 7 pre-existing cancelled
- `npm run security:static` / `security:backend` / `design:static` — pass
- `npm run supabase:test` — Docker unavailable in this environment
- PR: https://github.com/RAWCoder123/Mise/pull/1363
