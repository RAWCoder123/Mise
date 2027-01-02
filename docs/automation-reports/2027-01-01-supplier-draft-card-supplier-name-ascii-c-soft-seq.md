# Soft-seq: SupplierDraftCard supplier_name ASCII C

Date: 2027-01-01 23:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1050** (MISE-005WP) onto tip **#1990**
`@ fe658e12` (`cursor/mise-inventory-detail-supplier-name-ascii-c-soft-seq-ready`).

Pins Orders hub `SupplierDraftCard` supplier-name chrome and accessibility
interpolations through ASCII C presentation helpers so empty / Unicode-padded /
control-bearing `order.supplier_name` values soft-null to localized
`orders.card.supplier.none` instead of inventing a clean supplier label via
Unicode `.trim()` or rendering blank-looking supplier identity on
draft/sent/received cards (including tip delivery-attention open labels).

## Tip adaptations

Preserve tip Inventory detail supplier_name / item_name ASCII C, Orders review
supplier_name ASCII C, RecommendationDecisionRow item_name ASCII C, Orders hub
notice item_name ASCII C, Create Task list display body ASCII C, Daily Brief
missingData item ASCII C, Daily Report signal.line / sales top itemName ASCII C,
Inventory hub item.item_name ASCII C, Home greeting / StatusNotice /
ApprovalsSection ASCII-C pins, POS/Gmail connection-failure StatusNotice titles,
pilot-readiness one-tap gate, and purchase-authority recovery chrome already on
tip.

Soft-contested tip invent leave-alone adaptation: tip Inventory detail
supplier_name invent (`tests/inventoryDetailSupplierNameAsciiC.test.ts`)
previously left SupplierDraftCard as an alone-OK raw `order.supplier_name`
surface (only asserting absence of Inventory detail normalizers on the card).
Adapted to preserve the new SupplierDraftCard supplier_name ASCII-C path while
keeping pin count derived from source.

Leave alone: SupplierDraftCard line `itemName` (#972), Settings suppliers
`entry.supplierName` (#1054), daily-report `supplier.supplierName` (#1053),
Orders detail title supplier_name (#1016), miseDomain draft-order supplier_name
(#1034), and orderPresentation line labels (#887).

## Paths

- `services/domain/presentationSupplierDraftCardSupplierNameIdentity.ts`
- `components/SupplierDraftCard.tsx`
- `i18n/catalog.ts`
- `tests/supplierDraftCardSupplierNameAsciiC.test.ts`
- `tests/inventoryDetailSupplierNameAsciiC.test.ts` (tip invent soft adaptation)
- this report

## Inventing proof

- Prior always-pass `order.supplier_name` into supplierName Text and a11y
  interpolations (including tip `orders.card.openWithDeliveryAccessibility`)
  rendered blank-looking supplier identity for empty / Unicode-only-space names.
- Unicode `.trim()` on padded supplier names invents clean supplier identity
  before card chrome rendering.

## Verification

- Focused `tests/supplierDraftCardSupplierNameAsciiC.test.ts` — **5/5**
- Invent pins **77** assert call sites from source
- Tip invent adaptation: Inventory detail supplier_name pins **85** (was **83** on
  tip #1990; +2 for SupplierDraftCard path preservation)
- Tip invent unchanged: Orders review supplier_name **119** / Orders hub notice
  **122** / RecommendationDecisionRow **126** / Create Task body **68** /
  Inventory hub **95** / Inventory detail item_name **89** / greeting **92** /
  lowStock **67** / topRisk **67** / summary **64** / whyItMatters **63** /
  Approvals whyItMatters **63** / recommendedAction **61** / card.title **63** /
  approval-title **58** / approve-button **70** / sales top **90** /
  signal.line **95** / missingData item **105**
- Tip invent regression bundle **105/105** (tip #1990 recorded 100 across 20
  invent files; +5)
- `npm run typecheck` — passed
- `npm test` — **2112/2112** (tip #1990 recorded 2107; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1050**. Suggested merge: … → **#1990** → this PR (close draft
**#1050** when it merges; do not also merge #1050).
