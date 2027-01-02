# Soft-seq: Daily Report supplier.supplierName ASCII C

Date: 2027-01-02 00:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1053** (MISE-005WS) onto tip **#1991**
`@ afa2805f` (`cursor/mise-supplier-draft-card-supplier-name-ascii-c-soft-seq-ready`).

Pins daily-report supplier reliability chrome and reliability-summary accumulator
seeding through ASCII C presentation helpers so empty / Unicode-padded /
control-bearing `supplier.supplierName` / `order.supplier_name` values soft-null
to localized `dailyReport.supplierReliability.supplierName.none` instead of
inventing a clean supplier label via Unicode `.trim()` or rendering
blank-looking supplier identity on reliability rows.

## Scout notes

- Preferred alone-OK candidate **#972** (supplier draft line labels) conflicts
  with already-ready non-draft **#887** (orderPresentation line labels) on the
  same `utils/orderPresentation.ts` `scanSupplierOrderLines` path with
  incompatible soft-null vs preserve-em-space semantics. Skipped.
- **#1054** (Settings suppliers entry.supplierName) remains alone-OK for a later
  tip; this cut prefers the proven inventing path still live on tip
  (`supplierName: order.supplier_name.trim()` in `supplierReliability.ts`).

## Tip adaptations

Preserve tip Inventory detail supplier_name / item_name ASCII C, Orders review
supplier_name ASCII C, RecommendationDecisionRow item_name ASCII C, Orders hub
notice item_name ASCII C, SupplierDraftCard supplier_name ASCII C, Create Task
list display body ASCII C, Daily Brief missingData item ASCII C, Daily Report
signal.line / sales top itemName ASCII C, Inventory hub item.item_name ASCII C,
Home greeting / StatusNotice / ApprovalsSection ASCII-C pins, POS/Gmail
connection-failure StatusNotice titles, pilot-readiness one-tap gate, and
purchase-authority recovery chrome already on tip.

Soft-contested tip invent leave-alone adaptation: tip Daily Report sales top
itemName invent (`tests/dailyReportSalesTopItemNameAsciiC.test.ts`) previously
left `supplier.supplierName` as an alone-OK raw reliability-row surface and
asserted absence of `normalizeDailyReportSupplier*`. Adapted to preserve the new
daily-report supplierName ASCII-C path while keeping pin count derived from
source.

Leave alone: Settings suppliers `entry.supplierName` (#1054), supplier draft
line labels (#972 / contested with #887), Orders detail title supplier_name
(#1016), miseDomain draft-order supplier_name (#1034), and orderPresentation
line labels (#887).

## Paths

- `services/domain/presentationDailyReportSupplierNameIdentity.ts`
- `services/domain/supplierReliability.ts`
- `app/more/daily-report.tsx`
- `i18n/catalog.ts`
- `tests/dailyReportSupplierNameAsciiC.test.ts`
- `tests/dailyReportSalesTopItemNameAsciiC.test.ts` (tip invent soft adaptation)
- this report

## Inventing proof

- Prior always-pass `supplier.supplierName` into reliability-row signalType Text
  rendered blank-looking supplier identity for empty / Unicode-only-space names.
- Upstream `buildSupplierReliabilitySummary` Unicode-trimmed
  `order.supplier_name` when seeding the accumulator, inventing clean supplier
  identity before the daily-report row rendered.

## Verification

- Focused invent: **6/6** (`tests/dailyReportSupplierNameAsciiC.test.ts`)
- Invent pins **88** assert call sites from source
- Tip invent adaptation: Daily Report sales top pins **92** (was **90** on tip
  #1991; +2 for supplier path preservation)
- Tip invent unchanged: Orders review supplier_name **119** / Orders hub notice
  **122** / RecommendationDecisionRow **126** / Create Task body **68** /
  Inventory hub **95** / Inventory detail item_name **89** / Inventory detail
  supplier_name **85** / greeting **92** / lowStock **67** / topRisk **67** /
  summary **64** / whyItMatters **63** / Approvals whyItMatters **63** /
  recommendedAction **61** / card.title **63** / approval-title **58** /
  approve-button **70** / signal.line **95** / missingData item **105** /
  SupplierDraftCard supplier_name **77**
- Tip invent regression bundle **111/111** (tip #1991 recorded 105; +6)
- `npm run typecheck` — passed
- `npm test` — **2118/2118** (tip #1991 recorded 2112; +6)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1053**. Suggested merge: … → **#1991** → this PR (close draft
**#1053** when it merges; do not also merge #1053).
