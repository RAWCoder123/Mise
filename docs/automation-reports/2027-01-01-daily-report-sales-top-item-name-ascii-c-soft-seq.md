# Soft-seq: pin Daily Report sales top-sellers itemName to ASCII C

Date: 2027-01-01  
Branch: `cursor/mise-daily-report-sales-top-item-name-ascii-c-soft-seq-ready`  
Supersedes: draft **#1063** (MISE-005XC)  
Stacked on tip: **#1981** @ `67a1b799`

## Problem

Daily Report sales top-sellers always interpolated raw `item.itemName` into
`dailyReport.sales.topItemLine`. Empty / Unicode-only-space names rendered
blank-looking item identity; Unicode `.trim()` on padded names would invent a
clean item label before display.

## Changes

- Add `services/domain/presentationDailyReportSalesTopItemNameIdentity.ts`
  (ASCII C single-line prep; soft-null on empty / Unicode-padded / controls)
- Route Daily Report sales topItemLine `item` token through
  `normalizeDailyReportSalesTopItemName` so unsafe names fall through to
  localized `dailyReport.sales.topItem.itemName.none` (EN / ES / zh-Hans)
- Soft-seq tip adaptations: preserve tip Inventory hub item.item_name ASCII C
  and stacked Home greeting / StatusNotice topRisk / summary / whyItMatters /
  approval-title / ApprovalsSection whyItMatters / recommendedAction /
  card.title / approve-button a11y / StatusNotice low-stock itemName ASCII C
  pins, tip Home POS/Gmail connection-failure StatusNotice titles,
  pilot-readiness one-tap gate, and purchase-authority recovery CTAs
- Leave waste.topItem itemName, deliveries.line itemName, waste.event.unknownItem
  (#1018), supplier.supplierName (#1053), Orders hub notice item_name (#1057),
  Log Delivery history itemName (#1062), Inventory hub item.item_name (tip
  #1981), RecommendationDecisionRow item_name (#1055), and React list keys alone

## Inventing / bypass proof

- `Boolean("\u2003") === true` previously still rendered blank-looking
  Daily Report sales top-item identity
- `"\u2003Roma Tomatoes\u2003".trim() === "Roma Tomatoes"` inventing equality
- ASCII C soft-null restores `dailyReport.sales.topItem.itemName.none`

## Verification

- Focused `tests/dailyReportSalesTopItemNameAsciiC.test.ts` invent pins **90**
  assert call sites from source
- Tip invent unchanged outside this Daily Report pin: Inventory hub **95**,
  greeting **92**, lowStock **67**, topRisk **67**, summary **64**,
  whyItMatters **63**, Approvals whyItMatters **63**, recommendedAction **61**,
  card.title **63**, approval-title **58**, approve-button **70**
- `npm run typecheck` passed
- `npm test` **2067/2067** (tip #1981 recorded 2062; +5)
- `npm run security:static` / `security:backend` passed
- `npm run design:static` passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.
