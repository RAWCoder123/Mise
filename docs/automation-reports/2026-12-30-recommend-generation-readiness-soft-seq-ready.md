# Soft-seq ready-cut: recommend-generation pilot readiness gate

- Date: 2026-12-30 18:00Z
- Alone-OK / main tip superseded: **#1462** (also supersedes drafts **#713** / **#179**)
- Soft-seq base tip: **#1937** `@ 118c26af` (`cursor/mise-dependency-audit-hardening-soft-seq-ready`)
- Invent commit cherry-picked: `85257539`
- Soft-seq branch: `cursor/mise-recommend-generation-readiness-soft-seq-ready`

## Why

Purchase approve/create gates (#1935 / #1936) still leave a fail-open path: application recommendation generation and manual add-to-order can mint pending purchase recommendations when pilot `canRecommend` is incomplete. This tip revalidates readiness before those writes and clears pending suggestions on scheduled recompute when readiness is blocked or unverifiable.

## Soft contested

Keep tip authority; invent supplies the generation-path gate only.

1. Keep tip `isPilotReadinessRpcBlockedError` (domain + application re-export).
2. Keep tip demo schema **v15** (purchase-line ledger + count/canonical seed). Invent’s v14 schema bump is already covered by tip.
3. Keep tip soft-seq demo canonical preserve across repair; clear-and-reseed only on preset unit rename.
4. Keep tip fuller `buildRecommendationInserts` / `buildInsightsFromData` args (`timeZone`, `supplierSchedules`) while applying invent’s `requirePilotCanRecommend` fail-closed gate.
5. Keep tip inventory detail imports (`queueInventoryPurchaseUnitOperation`, `transferInventory`) and add invent readiness error typing for add-to-order UX.
6. Gate test repair assertion updated from invent `schema_version === 14` → tip **15**.

No migration. Soft additive with tip pilot-readiness RPC / approve gate / verification-gate / cupful-alias / MISE-005D / dependency-audit stack.

## Invent assert.* call sites (from source)

`tests/pilotRecommendGenerationGate.test.ts`: **32** `assert.*` call sites across 5 tests.

## Verification

- Invent assert.* call sites from source: **32** across 5 tests in `tests/pilotRecommendGenerationGate.test.ts`
- Focused invent + tip soft-contested suites: pass (gate/RPC/approve/demo/domain/waste/contracts)
- `npm test` **1847** / **1847** pass / 0 fail / 0 cancelled (tip #1937 recorded 1842; +5 dedicated)
- `npm run typecheck` — passed
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Suggested merge order

… → **#1937** → this PR (close #1462/#713/#179 when it merges; do not also merge those; this already includes #1937…#1690).
