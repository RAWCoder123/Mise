# Soft-seq ready: ordered purchase recommendation supplier_order_id evidence

Date: 2026-12-20 19:00Z  
Baseline tip: **#1771** `cursor/mise-purchase-line-recorded-by-evidence-soft-seq-ready` @ `b2f20725`  
Branch: `cursor/mise-ordered-purchase-recommendation-supplier-order-evidence-soft-seq-ready`  
Alone-OK superseded: **#1687** (`cursor/mise-ordered-purchase-recommendation-supplier-order-evidence-ready`)  
Draft tip superseded: **#1363**

## Gap

`purchase_recommendations.supplier_order_id` is nullable so pending / approved /
dismissed rows can exist before approve links a draft supplier order. Soft
constraints do not require a supplier order when `status = 'ordered'`. Direct
INSERT paths can therefore mint an ordered claim with no durable supplier-order
link. Hosted send writers never INSERT ordered — they UPDATE approved rows that
already carry `supplier_order_id`.

## Soft-seq recon

Cherry-picked `9bcba87ad78219cfc3ca21479a2669c11cd82980` onto tip `#1771` with
clean auto-merge (zero file overlap with tip purchase-line recorded_by /
supersede-target / credit-memo / credit-link / consistency_flags surfaces).
Migration `20261210190000_ordered_purchase_recommendation_supplier_order_evidence.sql`
already sorts after tip `20261208050000_purchase_line_recorded_by_evidence.sql`;
no forward-date rename required. Tip has no competing purchase_recommendations
BEFORE INSERT tips.

## Changes

- Domain helper `validateOrderedPurchaseRecommendationSupplierOrderEvidence`
  (`missing_supplier_order_id`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  ordered-implies-order CHECK — tip stays INSERT-only and leaves pending /
  approved / dismissed inserts and send UPDATEs alone)
- pgTAP plan=8 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/orderedPurchaseRecommendationSupplierOrderEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **32**
- pgTAP plan from source: **8** (assertion call sites: **8**)
- `npm test` — 1065 total / 1058 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=8)

## Supersedes

- Alone-OK ready **#1687**
- Draft **#1363**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1771** → **this PR**.

## Out of scope

- Contested receive stacks (#670 / #1108 / #1109)
- Approval_authority / approval_evaluated_at pairing (#1365 / #1366)
- supplier_orders sent/completed actor/time tips (#1318 / #1319 / #1640 / #1641)
- Re-inventing tip stack through #1771

Deploy the additive migration before hosted use.
