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

## Proof
- `npm run typecheck`
- Focused: `tests/posDepletionDiagnostics.test.ts`,
  `tests/posDepletionDiagnosticsUi.test.ts` — **9/9** (**39** assertion call
  sites counted from source)
- `npm test` — 692 total / 685 pass / 0 fail / 7 cancelled (inherited)
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
