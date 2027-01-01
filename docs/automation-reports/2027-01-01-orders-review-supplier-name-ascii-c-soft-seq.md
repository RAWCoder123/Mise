# Soft-seq: Orders review supplier_name ASCII C

Date: 2027-01-01 20:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1051** (MISE-005WQ) onto tip **#1987**
`@ a64603d9` (`cursor/mise-recommendation-decision-row-item-name-ascii-c-soft-seq-ready`).

Pins Orders hub review-queue `recommendation.supplier_name` (via grouped
`supplierName`) for:

- the drafts-lane pending card title when exactly one supplier group exists; and
- the review-lane supplier header Text

through ASCII C presentation helpers so empty / Unicode-padded / control-bearing
supplier names soft-null to localized `orders.review.supplierName.none`
(EN Supplier / ES Proveedor / zh-Hans 供应商).

## Tip adaptations

Preserve tip RecommendationDecisionRow item_name ASCII C, Orders hub notice
item_name ASCII C, Create Task list display body ASCII C, Daily Brief
missingData item ASCII C, Daily Report signal.line / sales top itemName ASCII C,
Inventory hub item.item_name ASCII C, Home greeting / StatusNotice /
ApprovalsSection ASCII-C pins, POS/Gmail connection-failure StatusNotice titles,
pilot-readiness one-tap gate, and purchase-authority recovery chrome already on
tip Orders / Home / RecommendationDecisionRow.

Soft-contested shared surfaces: `app/(tabs)/orders.tsx`, `i18n/catalog.ts`, and
tip invent leave-alone in `tests/ordersHubNoticeItemNameAsciiC.test.ts`
(alone-OK absence of `normalizeOrdersReviewSupplierName` adapted to the
tip-owned normalize path without changing the 122 invent pin count).

Leave alone: RecommendationDecisionRow item_name (already tip-owned #1987),
Orders hub notice item_name (already tip-owned #1986), SupplierDraftCard
`order.supplier_name` (#1050), Orders detail title supplier_name (#1016),
miseDomain draft-order supplier_name (#1034), supplier draft line labels
(#972), Inventory detail item_name (#1017), Inventory detail supplier_name
(#1052), and `orders.notice.copied` order.supplier_name interpolations.

## Paths

- `services/domain/presentationOrdersReviewSupplierNameIdentity.ts`
- `app/(tabs)/orders.tsx`
- `i18n/catalog.ts`
- `tests/ordersReviewSupplierNameAsciiC.test.ts`
- `tests/ordersHubNoticeItemNameAsciiC.test.ts` (tip leave-alone soft adaptation)
- this report

## Inventing proof

- Prior always-pass of raw grouped `supplierName` into pending title and review
  supplier header Text.
- Unicode `.trim()` on padded supplier names invents clean supplier identity
  before chrome interpolation.
- `Boolean("\u2003") === true` previously rendered blank-looking supplier tokens
  with no localized none fallback.

## Verification

- Focused `tests/ordersReviewSupplierNameAsciiC.test.ts` — 5/5
- Invent pins **119** assert call sites from source
- Tip invent unchanged: Orders hub notice **122** / RecommendationDecisionRow
  **126** / Create Task body **68** / Inventory hub **95** / greeting **92** /
  lowStock **67** / topRisk **67** / summary **64** / whyItMatters **63** /
  Approvals whyItMatters **63** / recommendedAction **61** / card.title **63** /
  approval-title **58** / approve-button **70** / sales top **90** /
  signal.line **95** / missingData item **105**
- Tip invent regression bundle 90/90 (tip #1987 recorded 85 across 17 invent
  files; +5)
- `npm run typecheck` — passed
- `npm test` — **2097/2097** (tip #1987 recorded 2092; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1051**. Suggested merge: … → **#1987** → this PR (close draft
**#1051** when it merges; do not also merge #1051).
