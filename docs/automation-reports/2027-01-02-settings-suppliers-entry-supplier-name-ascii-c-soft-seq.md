# Soft-seq: Settings suppliers entry.supplierName ASCII C

Date: 2027-01-02 01:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1054** (MISE-005WT) onto tip **#1992**
`@ 41fa06bc` (`cursor/mise-daily-report-supplier-name-ascii-c-soft-seq-ready`).

Pins Settings → Suppliers directory chrome, notice bodies, and accessibility
interpolations through ASCII C presentation helpers so empty / Unicode-padded /
control-bearing `entry.supplierName` values soft-null to localized
`settings.suppliers.supplierName.none` instead of inventing a clean supplier
label via Unicode `.trim()` or rendering blank-looking supplier identity.

## Scout notes

- Preferred alone-OK **#1054** remains alone-OK vs tip; no path conflict with
  contested **#972** / already-ready **#887** on `orderPresentation` scan path.
- Skipped contested #972/#887, receive #670/#1108–#1109, and leave-alone approval
  pairing #1365/#1366.
- Tip `app/settings/suppliers.tsx` gained delivery-schedule notice / day /
  cutoff accessibility surfaces after draft #1054; soft-seq covers those
  presentation interpolations too while leaving draft seeding, rename unchanged
  compare, and raw `entry.email` alone.

## Tip adaptations

Preserve tip Daily Report supplier.supplierName / sales top / signal.line,
Inventory detail supplier_name / item_name, Orders review / hub notice,
RecommendationDecisionRow, SupplierDraftCard supplier_name, Create Task body,
Daily Brief missingData, Inventory hub, and Home ASCII-C pins already on tip.

Soft-contested tip invent leave-alone adaptation: tip Daily Report supplier
invent (`tests/dailyReportSupplierNameAsciiC.test.ts`) previously left Settings
suppliers `entry.supplierName` as alone-OK draft #1054. Adapted to preserve the
new Settings suppliers ASCII-C path (pins **88 → 90**).

## Paths

- `services/domain/presentationSettingsSuppliersEntrySupplierNameIdentity.ts`
- `app/settings/suppliers.tsx`
- `i18n/catalog.ts`
- `tests/settingsSuppliersEntrySupplierNameAsciiC.test.ts`
- `tests/dailyReportSupplierNameAsciiC.test.ts` (tip invent soft adaptation)
- this report

## Inventing proof

- Prior always-pass `entry.supplierName` into directory supplierName Text and
  a11y / notice interpolations rendered blank-looking supplier identity for
  empty / Unicode-only-space names.
- Unicode `.trim()` on padded supplier names would invent a clean display label.

## Verification

- Focused invent: **5/5** (`tests/settingsSuppliersEntrySupplierNameAsciiC.test.ts`)
- Invent pins **98** assert call sites from source
- Tip invent adaptation: Daily Report supplier pins **90** (was **88** on tip
  #1992; +2)
- Tip invent unchanged: Orders review **119** / notice **122** /
  RecommendationDecisionRow **126** / Create Task body **68** / Inventory hub
  **95** / Inventory detail item_name **89** / Inventory detail supplier_name
  **85** / greeting **92** / lowStock **67** / topRisk **67** / summary **64** /
  whyItMatters **63** / Approvals whyItMatters **63** / recommendedAction **61** /
  card.title **63** / approval-title **58** / approve-button **70** /
  signal.line **95** / missingData item **105** / SupplierDraftCard
  supplier_name **77** / sales top **92**
- Tip invent regression bundle **116/116** (tip #1992 recorded 111; +5)
- `npm run typecheck` — passed
- `npm test` — **2123/2123** (tip #1992 recorded 2118; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1054**. Suggested merge: … → **#1992** → this PR (close draft
**#1054** when it merges; do not also merge #1054).
