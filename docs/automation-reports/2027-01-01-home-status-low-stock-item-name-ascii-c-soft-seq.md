# Soft-seq: pin Home StatusNotice low-stock itemName to ASCII C

Date: 2027-01-01  
Branch: `cursor/mise-home-status-low-stock-item-name-ascii-c-soft-seq-ready`  
Supersedes: draft **#1178** (MISE-005ZT)  
Stacked on tip: **#1978** @ `d25fa5cc`

## Problem

Home restaurant-status `StatusNotice` always passed raw
`primaryMenuRisk.itemName` (from `item.item_name`) into
`home.alert.lowStock.itemTitle`. Empty / Unicode-only-space names rendered
blank-looking low-stock titles; Unicode `.trim()` on padded names would invent
a clean inventory label before interpolation.

## Changes

- Add `services/domain/presentationHomeStatusLowStockItemNameIdentity.ts`
  (ASCII C single-line prep; soft-null on empty / Unicode-padded / controls)
- Route StatusNotice low-stock `{item}` through
  `normalizeHomeStatusLowStockItemName` so unsafe names fall through to new
  localized `home.alert.lowStock.itemName.none` (EN / ES / zh-Hans)
- Soft-seq tip adaptations: preserve stacked StatusNotice topRisk / summary /
  whyItMatters / approval-title / ApprovalsSection whyItMatters /
  recommendedAction / card.title / approve-button a11y pins, tip Home
  POS/Gmail connection-failure outlook, pilot-readiness one-tap gate, and
  purchase-authority recovery CTAs
- Leave Home greeting `restaurant.name` alone

## Inventing / bypass proof

- `Boolean("\u2003") === true` previously still rendered as the `{item}` slot
  with no localized none fallback
- `"\u2003Chicken Breast\u2003".trim() === "Chicken Breast"` inventing equality
- Source path: `buildOperatingOutlook` → `itemName: item.item_name`
- ASCII C soft-null restores `home.alert.lowStock.itemName.none`

## Verification

- Focused `tests/homeStatusLowStockItemNameAsciiC.test.ts` invent pins **66**
  assert call sites from source (37+13+9+4+3)
- Tip invent preserved without adaptation (low-stock title path is independent
  of tip topRisk / summary / whyItMatters / approval-title / ApprovalsSection
  invent pins): topRisk **66**, summary **63**, whyItMatters **62**,
  approval-title **58**; ApprovalsSection whyItMatters **62**,
  recommendedAction **60**, card.title **62**, approve-button a11y **70**
- `npm run typecheck` passed
- `npm test` **2052/2052** (tip #1978 recorded 2047; +5)
- `npm run security:static` / `security:backend` passed
- `npm run design:static` passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.
