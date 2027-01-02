# Soft-seq: Inventory detail item_name ASCII C

Date: 2027-01-01 21:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1017** (MISE-005VI) onto tip **#1988**
`@ f803607d` (`cursor/mise-orders-review-supplier-name-ascii-c-soft-seq-ready`).

Pins Inventory detail Screen title `item?.item_name` through ASCII C
presentation helpers so empty / Unicode-padded / control-bearing item names
soft-null to localized `inventory.detail.title` instead of inventing a clean
item label via Unicode `.trim()` or bypassing the fallback through the prior
`??` row.

## Tip adaptations

Preserve tip Orders review supplier_name ASCII C, RecommendationDecisionRow
item_name ASCII C, Orders hub notice item_name ASCII C, Create Task list
display body ASCII C, Daily Brief missingData item ASCII C, Daily Report
signal.line / sales top itemName ASCII C, Inventory hub item.item_name ASCII C,
Home greeting / StatusNotice / ApprovalsSection ASCII-C pins, POS/Gmail
connection-failure StatusNotice titles, pilot-readiness one-tap gate, and
purchase-authority recovery chrome already on tip.

No soft-contested tip invent leave-alone adaptation required: tip invents that
forbid `normalizeInventoryDetailItemName` assert against Inventory hub / Orders
hub / RecommendationDecisionRow sources, which this tip does not rewrite.

Leave alone: Inventory detail subtitle `supplier_name` (#1052), Inventory hub
row item.item_name (already tip-owned #1981), SupplierDraftCard
`order.supplier_name` (#1050), supplier draft line labels (#972), Orders detail
title supplier_name (#1016), and this screen's add-action a11y
`item.item_name` interpolation.

## Paths

- `services/domain/presentationInventoryDetailItemNameIdentity.ts`
- `app/inventory/[id].tsx`
- `tests/inventoryDetailItemNameAsciiC.test.ts`
- this report

## Inventing proof

- Prior `item?.item_name ?? t("inventory.detail.title")` let non-nullish
  Unicode-only space and empty string bypass the intentional localized
  fallback.
- Unicode `.trim()` on padded item names invents clean item identity before
  Screen title interpolation.

## Verification

- Focused `tests/inventoryDetailItemNameAsciiC.test.ts` — 5/5
- Invent pins **88** assert call sites from source
- Tip invent unchanged: Orders review supplier_name **119** / Orders hub notice
  **122** / RecommendationDecisionRow **126** / Create Task body **68** /
  Inventory hub **95** / greeting **92** / lowStock **67** / topRisk **67** /
  summary **64** / whyItMatters **63** / Approvals whyItMatters **63** /
  recommendedAction **61** / card.title **63** / approval-title **58** /
  approve-button **70** / sales top **90** / signal.line **95** / missingData
  item **105**
- Tip invent regression bundle **95/95** (tip #1988 recorded 90 across 18
  invent files; +5)
- `npm run typecheck` — passed
- `npm test` — **2102/2102** (tip #1988 recorded 2097; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1017**. Suggested merge: … → **#1988** → this PR (close draft
**#1017** when it merges; do not also merge #1017).
