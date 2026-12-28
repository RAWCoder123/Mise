# POS depletion skip diagnostics (2026-09-02)

## Gap
Operators could see sync “rows imported” and recipe coverage percent, but not a
tenant-safe breakdown of which **today’s** POS sales actually skip inventory
depletion — unverified catalog mappings, missing recipe baselines, incompatible
recipe units, or missing inventory items.

## Slice
- Pure domain classifier `buildPosDepletionDiagnostics` over planning sales
- Application read via existing `fetchPlanningData` (no migration)
- More hub browse screen `/more/pos-depletion` with fail-closed load state
- Compact attention cards on Settings → POS and Settings → Recipes
- EN / ES / zh-Hans copy

## Explicit non-goals
- Hosted SQL skip counters on sync RPCs
- Cash-only / non-itemized Square refunds
- Recipe unit repair mutations (open #297)
- Inventing MOQ / lead_time / expiration

## Ready cut (2026-12-07 16:00Z)
- Rebased draft #359 (`afaea120`) onto `origin/main` `78da7376`
- Branch: `cursor/mise-pos-depletion-diagnostics-ready`
- Alone-OK non-migration operator tip; composes with cash-refund diagnostics
  (#1559) and inventory prediction ready-cuts without schema conflict

## Soft-seq ready cut (2026-12-20 09:00Z)
- Soft-seq onto tip #1762 (`111e85d9`) as
  `cursor/mise-pos-depletion-diagnostics-soft-seq-ready`
- Report: `docs/automation-reports/2026-12-20-pos-depletion-diagnostics-soft-seq-ready.md`
- Supersedes alone-OK #1613 and draft #359 once the soft-seq PR merges

## Proof
- `npm run typecheck`
- Focused: `tests/posDepletionDiagnostics.test.ts`,
  `tests/posDepletionDiagnosticsUi.test.ts` — **9/9** (**39** assertion call
  sites counted from source)
- `npm test` — 1015 total / 1008 pass / 0 fail / 7 cancelled (soft-seq tip)
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
