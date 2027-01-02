# Soft-seq: Inventory detail supplier_name ASCII C

Date: 2027-01-01 22:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1052** (MISE-005WR) onto tip **#1989**
`@ a66e56f8` (`cursor/mise-inventory-detail-item-name-ascii-c-soft-seq-ready`).

Pins Inventory detail Screen subtitle `item.supplier_name` through ASCII C
presentation helpers so empty / Unicode-padded / control-bearing supplier names
soft-null to localized `inventory.detail.supplierName.none` instead of inventing
a clean supplier label via Unicode `.trim()` or rendering blank-looking supplier
copy before the category separator (`" · Produce"` / `"  · Produce"`).

## Tip adaptations

Preserve tip Inventory detail title item_name ASCII C, Orders review
supplier_name ASCII C, RecommendationDecisionRow item_name ASCII C, Orders hub
notice item_name ASCII C, Create Task list display body ASCII C, Daily Brief
missingData item ASCII C, Daily Report signal.line / sales top itemName ASCII C,
Inventory hub item.item_name ASCII C, Home greeting / StatusNotice /
ApprovalsSection ASCII-C pins, POS/Gmail connection-failure StatusNotice titles,
pilot-readiness one-tap gate, and purchase-authority recovery chrome already on
tip.

Soft-contested tip invent leave-alone adaptation: tip Inventory detail item_name
invent (`tests/inventoryDetailItemNameAsciiC.test.ts`) previously required the
raw subtitle `item.supplier_name` pass-through and absence of
`normalizeInventoryDetailSupplierName`. Adapted to preserve the new subtitle
supplier_name ASCII-C path while keeping pin count derived from source.

Leave alone: SupplierDraftCard `order.supplier_name` (#1050), supplier draft
line labels (#972), Settings suppliers `entry.supplierName` (#1054),
daily-report `supplier.supplierName` (#1053), Orders detail title supplier_name
(#1016), Inventory detail subtitle `item.category`, and this screen's
add-action a11y `item.item_name` interpolation.

## Paths

- `services/domain/presentationInventoryDetailSupplierNameIdentity.ts`
- `app/inventory/[id].tsx`
- `i18n/catalog.ts`
- `tests/inventoryDetailSupplierNameAsciiC.test.ts`
- `tests/inventoryDetailItemNameAsciiC.test.ts` (tip invent soft adaptation)
- this report

## Inventing proof

- Prior `subtitle={item ? \`${item.supplier_name} · ${item.category}\` : ...}`
  always passed raw supplier_name, so Unicode-only space and empty string
  rendered blank-looking supplier identity before the category separator.
- Unicode `.trim()` on padded supplier names invents clean supplier identity
  before subtitle interpolation.

## Verification

- Focused `tests/inventoryDetailSupplierNameAsciiC.test.ts` — **5/5**
- Invent pins **83** assert call sites from source
- Tip invent adaptation: Inventory detail item_name pins **89** (was **88** on
  tip #1989; +1 for supplier path preservation)
- Tip invent unchanged: Orders review supplier_name **119** / Orders hub notice
  **122** / RecommendationDecisionRow **126** / Create Task body **68** /
  Inventory hub **95** / greeting **92** / lowStock **67** / topRisk **67** /
  summary **64** / whyItMatters **63** / Approvals whyItMatters **63** /
  recommendedAction **61** / card.title **63** / approval-title **58** /
  approve-button **70** / sales top **90** / signal.line **95** / missingData
  item **105**
- Tip invent regression bundle **100/100** (tip #1989 recorded 95 across 19
  invent files; +5)
- `npm run typecheck` — passed
- `npm test` — **2107/2107** (tip #1989 recorded 2102; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1052**. Suggested merge: … → **#1989** → this PR (close draft
**#1052** when it merges; do not also merge #1052).
