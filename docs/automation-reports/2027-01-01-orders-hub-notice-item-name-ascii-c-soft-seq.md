# Soft-seq: Orders hub notice item_name ASCII C

Date: 2027-01-01 18:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1057** (MISE-005WW) onto tip **#1985**
`@ 46d5f9f4` (`cursor/mise-create-task-list-display-body-ascii-c-soft-seq-ready`).

Pins Orders hub StatusNotice / undo-toast recommendation `item_name`
interpolations through ASCII C presentation helpers so empty / Unicode-padded /
control-bearing item names soft-null to localized `orders.notice.itemName.none`
(EN Item / ES Artículo / zh-Hans 商品).

## Tip adaptations

Preserve tip Create Task list display body ASCII C, Daily Brief missingData
item ASCII C, Daily Report signal.line / sales top itemName ASCII C, Inventory
hub item.item_name ASCII C, Home greeting / StatusNotice / ApprovalsSection
ASCII-C pins, POS/Gmail connection-failure StatusNotice titles, pilot-readiness
one-tap gate, and purchase-authority recovery chrome already on tip Orders /
Home. Soft-contested shared surfaces: `app/(tabs)/orders.tsx`, `i18n/catalog.ts`.

Leave alone: RecommendationDecisionRow item_name (#1055), Inventory hub
item.item_name (already tip-owned #1981), Inventory detail item_name (#1017),
Inventory detail supplier_name (#1052), Orders review recommendation.supplier_name
(#1051), SupplierDraftCard supplier_name (#1050), SupplierDraftCard line.itemName
(#972), inventory count `line.item_name`, and `orders.notice.copied` supplier
interpolations.

## Paths

- `services/domain/presentationOrdersHubNoticeItemNameIdentity.ts`
- `app/(tabs)/orders.tsx`
- `i18n/catalog.ts`
- `tests/ordersHubNoticeItemNameAsciiC.test.ts`
- this report

## Inventing proof

- Prior always-pass of raw `approved.item_name` / `dismissed.item_name` /
  `restored.item_name` / `visibleUndoAction.recommendation.item_name` into
  StatusNotice and undo toast / a11y copy.
- Unicode `.trim()` on padded item names invents clean item identity before
  notice interpolation.
- `Boolean("\u2003") === true` previously interpolated blank-looking item
  tokens with no localized none fallback.

## Verification

- Focused `tests/ordersHubNoticeItemNameAsciiC.test.ts` — 5/5
- Invent pins **122** assert call sites from source
- Tip invent unchanged: Create Task body **68** / Inventory hub **95** /
  greeting **92** / lowStock **67** / topRisk **67** / summary **64** /
  whyItMatters **63** / Approvals whyItMatters **63** / recommendedAction **61** /
  card.title **63** / approval-title **58** / approve-button **70** / sales top
  **90** / signal.line **95** / missingData item **105**
- Tip invent regression bundle 75/75
- `npm run typecheck` — passed
- `npm test` — **2087/2087** (tip #1985 recorded 2082; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1057**. Suggested merge: … → **#1985** → this PR (close draft
**#1057** when it merges; do not also merge #1057).
