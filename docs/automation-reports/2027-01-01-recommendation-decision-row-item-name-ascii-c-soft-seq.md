# Soft-seq: RecommendationDecisionRow item_name ASCII C

Date: 2027-01-01 19:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1055** (MISE-005WU) onto tip **#1986**
`@ 240ca3ed` (`cursor/mise-orders-hub-notice-item-name-ascii-c-soft-seq-ready`).

Pins Orders review `RecommendationDecisionRow` `recommendation.item_name` Text
and a11y interpolations (including tip-owned `orders.readiness.reviewSetupAccessibility`)
through ASCII C presentation helpers so empty / Unicode-padded / control-bearing
item names soft-null to localized `orders.recommendation.itemName.none`
(EN Item / ES Artículo / zh-Hans 商品).

## Tip adaptations

Preserve tip Orders hub notice item_name ASCII C, Create Task list display body
ASCII C, Daily Brief missingData item ASCII C, Daily Report signal.line / sales
top itemName ASCII C, Inventory hub item.item_name ASCII C, Home greeting /
StatusNotice / ApprovalsSection ASCII-C pins, POS/Gmail connection-failure
StatusNotice titles, pilot-readiness one-tap gate, and purchase-authority
recovery chrome already on tip Orders / Home / RecommendationDecisionRow.
Soft-contested shared surfaces: `components/RecommendationDecisionRow.tsx`,
`i18n/catalog.ts`, and tip invent leave-alone in
`tests/ordersHubNoticeItemNameAsciiC.test.ts` (raw `{recommendation.item_name}`
alone-OK assertion adapted to the tip-owned normalize path without changing the
122 invent pin count).

Leave alone: Orders hub notice item_name (already tip-owned #1986), Inventory
hub item.item_name (already tip-owned #1981), Inventory detail item_name
(#1017), Inventory detail supplier_name (#1052), Orders review
recommendation.supplier_name (#1051), SupplierDraftCard supplier_name (#1050),
SupplierDraftCard line.itemName (#972), and recommendation.reason free-text.

## Paths

- `services/domain/presentationRecommendationDecisionRowItemNameIdentity.ts`
- `components/RecommendationDecisionRow.tsx`
- `i18n/catalog.ts`
- `tests/recommendationDecisionRowItemNameAsciiC.test.ts`
- `tests/ordersHubNoticeItemNameAsciiC.test.ts` (tip leave-alone soft adaptation)
- this report

## Inventing proof

- Prior always-pass of raw `recommendation.item_name` into itemName Text and
  a11y interpolations, including tip readiness review-setup accessibility.
- Unicode `.trim()` on padded item names invents clean item identity before
  chrome interpolation.
- `Boolean("\u2003") === true` previously rendered blank-looking item tokens
  with no localized none fallback.

## Verification

- Focused `tests/recommendationDecisionRowItemNameAsciiC.test.ts` — 5/5
- Invent pins **126** assert call sites from source
- Tip invent unchanged: Orders hub notice **122** / Create Task body **68** /
  Inventory hub **95** / greeting **92** / lowStock **67** / topRisk **67** /
  summary **64** / whyItMatters **63** / Approvals whyItMatters **63** /
  recommendedAction **61** / card.title **63** / approval-title **58** /
  approve-button **70** / sales top **90** / signal.line **95** / missingData
  item **105**
- Tip invent regression bundle 85/85 (tip #1986 recorded 80 across 16 invent
  files; +5)
- `npm run typecheck` — passed
- `npm test` — **2092/2092** (tip #1986 recorded 2087; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1055**. Suggested merge: … → **#1986** → this PR (close draft
**#1055** when it merges; do not also merge #1055).
