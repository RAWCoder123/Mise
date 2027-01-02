# Soft-seq: Daily Brief missingData item ASCII C

Date: 2027-01-01 16:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1180** (MISE-005ZV) onto tip **#1983**
`@ 69104e58` (`cursor/mise-daily-report-signal-line-ascii-c-soft-seq-ready`).

Pins each Daily Brief Board `finding.freshness.missingData` token through ASCII
C presentation helpers before join so empty / Unicode-padded / control-bearing
free-form entries (including `menu_mapping:${name}` item names) soft-null to
localized `dailyBrief.missingData.item.none` (EN Data / ES Dato / zh-Hans 数据).

## Tip adaptations

Preserve tip Inventory hub item.item_name ASCII C, Home greeting / StatusNotice /
ApprovalsSection ASCII-C pins, POS/Gmail connection-failure StatusNotice titles,
pilot-readiness one-tap gate, purchase-authority recovery CTAs, Daily Report
sales top-sellers itemName ASCII C, Daily Report signal.line ASCII C (tip
#1983), and Daily Brief Board structured evidence presentation. Soft-contested
shared surfaces: `components/dailyBrief/DailyBriefBoard.tsx`, `i18n/catalog.ts`.

Leave alone: finding.title (#1145), explanation (#1142), affectedWorkflow
(deferred), recommendedAction body, and Phase Brief FindingRow surfaces
(#1156 / #1157).

## Paths

- `services/domain/presentationDailyBriefMissingDataItemIdentity.ts`
- `components/dailyBrief/DailyBriefBoard.tsx`
- `i18n/catalog.ts`
- `tests/dailyBriefMissingDataItemAsciiC.test.ts`
- this report

## Inventing proof

- Always-pass Board join of raw `finding.freshness.missingData` into
  `dailyBrief.missingData` `{items}`.
- `Boolean("\u2003") === true` previously rendered a blank-looking Missing
  token with no localized none fallback.
- `"\u2003Chicken Breast\u2003".trim()` invents clean free-form menu identity
  via domain `boundedText` before `menu_mapping:${name}` embed / Board join.

## Verification

- Focused `tests/dailyBriefMissingDataItemAsciiC.test.ts` — 5/5
- Invent pins **105** assert call sites from source
- Tip invent unchanged: Inventory hub **95** / greeting **92** / lowStock **67** /
  topRisk **67** / summary **64** / whyItMatters **63** / Approvals whyItMatters
  **63** / recommendedAction **61** / card.title **63** / approval-title **58** /
  approve-button **70** / sales top **90** / signal.line **95**
- Tip invent regression bundle 65/65
- `npm run typecheck` — passed
- `npm test` — **2077/2077** (tip #1983 recorded 2072; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1180**. Suggested merge: … → **#1983** → this PR (close draft
**#1180** when it merges; do not also merge #1180).
