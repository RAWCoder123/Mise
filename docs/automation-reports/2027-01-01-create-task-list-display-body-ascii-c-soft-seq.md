# Soft-seq: Create Task list display body ASCII C

Date: 2027-01-01 17:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1181** (MISE-005ZW) onto tip **#1984**
`@ 57756f19` (`cursor/mise-daily-brief-missing-data-ascii-c-soft-seq-ready`).

Pins Create Task list-row `task.detail` (restaurant) and `task.body` (personal)
through ASCII C presentation helpers so empty / Unicode-padded / control-bearing
free-form bodies soft-null to localized `operatorTasks.list.body.none`
(EN Note / ES Nota / zh-Hans 说明) when the raw field is present. Null / empty
raw body still omits the Text.

## Tip adaptations

Preserve tip Daily Brief missingData item ASCII C, Daily Report signal.line /
sales top itemName ASCII C, Inventory hub item.item_name ASCII C, Home greeting /
StatusNotice / ApprovalsSection ASCII-C pins, POS/Gmail connection-failure
StatusNotice titles, pilot-readiness one-tap gate, purchase-authority recovery
CTAs, and Daily Brief structured evidence presentation. Soft-contested shared
surfaces: `app/more/create-task.tsx`, `i18n/catalog.ts`.

Leave alone: Create Task list display task.title (#1152), list-row a11y (#1072),
ChoiceRow dependency `label={task.title}` (#1153), form save-path title/body,
Task detail shared/operational surfaces (#1159 / #1160 / #1165), and Activity
evidence.summary (#1155).

## Paths

- `services/domain/presentationCreateTaskListDisplayBodyIdentity.ts`
- `app/more/create-task.tsx`
- `i18n/catalog.ts`
- `tests/createTaskListDisplayBodyAsciiC.test.ts`
- this report

## Inventing proof

- Prior truthy-gated always-pass of raw `task.detail` / `task.body` into
  list-row `taskBody` Text.
- Restaurant `optionalText(row.detail)` Unicode `.trim()` and personal
  `normalizeOperatorTaskBody` Unicode-aware `\s` end-trim invent clean body
  identity before list cards render it.
- `Boolean("\u2003") === true` previously rendered blank-looking taskBody Text
  with no localized none fallback.

## Verification

- Focused `tests/createTaskListDisplayBodyAsciiC.test.ts` — 5/5
- Invent pins **68** assert call sites from source
- Tip invent unchanged: Inventory hub **95** / greeting **92** / lowStock **67** /
  topRisk **67** / summary **64** / whyItMatters **63** / Approvals whyItMatters
  **63** / recommendedAction **61** / card.title **63** / approval-title **58** /
  approve-button **70** / sales top **90** / signal.line **95** / missingData
  item **105**
- Tip invent regression bundle 70/70
- `npm run typecheck` — passed
- `npm test` — **2082/2082** (tip #1984 recorded 2077; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed


## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1181**. Suggested merge: … → **#1984** → this PR (close draft
**#1181** when it merges; do not also merge #1181).
