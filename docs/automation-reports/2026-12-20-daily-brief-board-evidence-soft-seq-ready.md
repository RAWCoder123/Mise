# Soft-seq ready: Daily Brief Board structured evidence (2026-12-20)

## Summary

Soft-seq ready-cut of alone-OK **#1610** (Surface structured evidence on Daily
Brief Board findings; draft **#1245**) onto tip **#1761**
(`cursor/mise-security-static-owned-tables-parity-soft-seq-ready` @ `b4231ffe`).

Ready branch HEAD is the tip of
`cursor/mise-daily-brief-board-evidence-soft-seq-ready`.

## Problem

Daily Brief Board finding cards already computed confidence rationale and
evidence summaries, but the UI only showed a confidence percent and evidence
count. Operators approved, edited, or dismissed without reading the grounded
detail.

## Change

- Add `presentDailyBriefFindingEvidence` presentation helper (fail-closed on
  blank values; caps evidence bullets at 3; preview 2)
- Update `FindingCard` to show confidence rationale, capped evidence bullets,
  and progressive disclosure
- Add EN / ES / zh-Hans chrome labels
- Unit + UI pin tests

## Soft-seq recon

Cherry-picked `59fa4d2c` onto tip `#1761`. Auto-merged `i18n/catalog.ts` with
tip locale expansions; Board component and presentation helper had no tip
overlap conflicts. No migrations.

## Supersedes

- Alone-OK ready **#1610** (`cursor/mise-daily-brief-board-evidence-ready`)
- Draft **#1245**
- Parallel main-based branch `cursor/mise-daily-brief-board-evidence-main`

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1761** → **this PR**.

## Verification

- `npm run typecheck` — passed
- Focused: `tests/dailyBriefEvidencePresentation.test.ts` +
  `tests/dailyBriefAndExportUi.test.ts` — **6/6**
- Assertion call sites counted from source: **69**
  (10 presentation + 59 UI pin `assert.` call sites)
- `npm test` — 1006 total / 999 pass / 0 fail / 7 cancelled
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Out of scope

- Domain English evidence summary strings remain English (chrome labels only)
- Compact-preview a11y / Board `notFound` remain deferred
- Contested receive stacks (#670 / #1108–#1109)
- Re-inventing tip stack through #1761
- POS depletion diagnostics (#1613) — next alone-OK soft-seq candidate
