# Soft-seq: Daily Report signal.line ASCII C

Date: 2027-01-01 15:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1179** (MISE-005ZU) onto tip **#1982**
`@ d2ce5afc` (`cursor/mise-daily-report-sales-top-item-name-ascii-c-soft-seq-ready`).

Pins Daily Report closeout `signalsByType[].line` through ASCII C presentation
helpers so empty / Unicode-padded / control-bearing insight-derived lines
soft-null to localized `dailyReport.signal.line.none` (EN Signal / ES Señal /
zh-Hans 信号).

## Tip adaptations

Preserve tip Inventory hub item.item_name ASCII C, Home greeting / StatusNotice /
ApprovalsSection ASCII-C pins, POS/Gmail connection-failure StatusNotice titles,
pilot-readiness one-tap gate, purchase-authority recovery CTAs, and Daily Report
sales top-sellers itemName ASCII C (tip #1982). Soft-contested shared surfaces:
`app/more/daily-report.tsx`, `i18n/catalog.ts`.

Leave alone: advice action.title (#1173) / action.detail (#1174), askBriefingText
(#866), learning memoryCopy / memoryNextStep / credibilityNextStep (#1175–#1177),
credibilityLabel (#258), Insights signal presentation tips (#1166–#1168), and
empty closeout placeholder localization (#258).

## Paths

- `services/domain/presentationDailyReportSignalLineIdentity.ts`
- `app/more/daily-report.tsx`
- `i18n/catalog.ts`
- `tests/dailyReportSignalLineAsciiC.test.ts`
- this report

## Inventing proof

- Always-pass `{signal.line}` from free-form insight fields via `pickSignalLine`.
- `Boolean("\u2003") === true` previously rendered a blank-looking signal body.
- `"\u2003Review waste before closeout\u2003".trim()` invents clean action/why
  identity in domain before display.

## Verification

- Focused `tests/dailyReportSignalLineAsciiC.test.ts` — 5/5
- Invent pins **95** assert call sites from source
- Tip invent unchanged: Inventory hub **95** / greeting **92** / lowStock **67** /
  topRisk **67** / summary **64** / whyItMatters **63** / Approvals whyItMatters
  **63** / recommendedAction **61** / card.title **63** / approval-title **58** /
  approve-button **70** / sales top **90**
- Tip invent regression bundle 65/65
- `npm run typecheck` — passed
- `npm test` — **2072/2072** (tip #1982 recorded 2067; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1179**. Suggested merge: … → **#1982** → this PR (close draft
**#1179** when it merges; do not also merge #1179).
