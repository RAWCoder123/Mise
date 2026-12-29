# Soft-seq ready: POS depletion skip diagnostics (2026-12-20)

## Summary

Soft-seq ready-cut of alone-OK **#1613** (Surface POS depletion skip diagnostics
for operators; draft **#359**) onto tip **#1762**
(`cursor/mise-daily-brief-board-evidence-soft-seq-ready` @ `111e85d9`).

Ready branch HEAD is the tip of
`cursor/mise-pos-depletion-diagnostics-soft-seq-ready`.

## Problem

Operators could see sync import counts and recipe coverage, but not which of
today’s POS sales actually skip inventory depletion — unverified mappings,
missing recipe baselines, incompatible units, or missing inventory items.

## Change

- Domain `buildPosDepletionDiagnostics` classifies today’s sales as depleting,
  fully skipped, or partial unit attention
- Application read via existing `fetchPlanningData` (no migration)
- More hub browse screen `/more/pos-depletion` with fail-closed load state
- Compact attention cards on Settings → POS and Settings → Recipes
- EN / ES / zh-Hans copy

## Soft-seq recon

Cherry-picked `34b879ce` onto tip `#1762`. Conflicts resolved by keeping both
sides:

- `app/(tabs)/more.tsx` — retained tip `Receipt` import and incoming `PlugZap`
- `scripts/mobile-route-smoke.mjs` — retained tip
  `/more/purchase-line-credit-attachments` and incoming `/more/pos-depletion`

Auto-merged `i18n/catalog.ts`, `app/_layout.tsx`, `app/settings/recipes.tsx`,
`services/miseService.ts`, and related wiring tests with tip expansions. No
migrations.

## Supersedes

- Alone-OK ready **#1613** (`cursor/mise-pos-depletion-diagnostics-ready`)
- Draft **#359**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1762** → **this PR**.

## Verification

- `npm run typecheck` — passed
- Focused: `tests/posDepletionDiagnostics.test.ts` +
  `tests/posDepletionDiagnosticsUi.test.ts` — **9/9**
- Assertion call sites counted from source: **39**
- `npm test` — 1015 total / 1008 pass / 0 fail / 7 cancelled
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Out of scope

- Hosted SQL skip counters on sync RPCs
- Cash-only / non-itemized Square refunds (see #1559)
- Recipe unit repair mutations
- Contested receive stacks (#670 / #1108–#1109)
- Re-inventing tip stack through #1762
