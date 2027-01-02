# Soft-seq: pin Inventory hub item.item_name to ASCII C

Date: 2027-01-01  
Branch: `cursor/mise-inventory-hub-item-name-ascii-c-soft-seq-ready`  
Supersedes: draft **#1056** (MISE-005WV)  
Stacked on tip: **#1980** @ `7e625e8f`

## Problem

Inventory hub list `InventoryListRow` always rendered raw `item.item_name` into
the OperationalRow title and accessibility ledger interpolations. Empty /
Unicode-only-space names rendered blank-looking item identity; Unicode
`.trim()` on padded names would invent a clean item label before display.

## Changes

- Add `services/domain/presentationInventoryHubItemNameIdentity.ts`
  (ASCII C single-line prep; soft-null on empty / Unicode-padded / controls)
- Route Inventory hub OperationalRow title + a11y item token through
  `normalizeInventoryHubItemName` so unsafe names fall through to localized
  `inventory.row.itemName.none` (EN / ES / zh-Hans)
- Soft-seq tip adaptations: preserve stacked Home greeting / StatusNotice
  topRisk / summary / whyItMatters / approval-title / ApprovalsSection
  whyItMatters / recommendedAction / card.title / approve-button a11y /
  StatusNotice low-stock itemName ASCII C pins, tip Home POS/Gmail
  connection-failure StatusNotice titles, pilot-readiness one-tap gate, and
  purchase-authority recovery CTAs
- Leave Inventory detail item_name (#1017), Inventory detail supplier_name
  (#1052), RecommendationDecisionRow item_name (#1055), Orders review
  supplier_name (#1051), SupplierDraftCard supplier_name (#1050),
  SupplierDraftCard line.itemName (#972), Orders hub notice item_name
  (#1057), inventory count line.item_name (#1058), Log Delivery pick-list
  item.item_name (#1059), hub search/filter matching, and Daily Report sales
  top-item itemName (#1063) alone

## Inventing / bypass proof

- `Boolean("\u2003") === true` previously still rendered blank-looking
  OperationalRow title / a11y item identity
- `"\u2003Roma Tomatoes\u2003".trim() === "Roma Tomatoes"` inventing equality
- ASCII C soft-null restores `inventory.row.itemName.none`

## Verification

- Focused `tests/inventoryHubItemNameAsciiC.test.ts` invent pins **95**
  assert call sites from source
- Tip invent unchanged (Inventory hub is outside `home.tsx`): greeting **92**,
  lowStock **67**, topRisk **67**, summary **64**, whyItMatters **63**,
  Approvals whyItMatters **63**, recommendedAction **61**, card.title **63**,
  approval-title **58**, approve-button **70**
- `npm run typecheck` passed
- `npm test` **2062/2062** (tip #1980 recorded 2057; +5)
- `npm run security:static` / `security:backend` passed
- `npm run design:static` passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.
