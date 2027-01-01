# Soft-seq ready cut: manager inventory adjustment ledger

Date: 2026-12-31 21:00Z  
Alone-OK draft superseded: draft **#348** Allow managers to record signed inventory ledger adjustments  
Soft-seq ready PR branch: `cursor/mise-inventory-adjustment-ledger-soft-seq-ready`  
Stacked on tip **#1964** @ `c2b4b59f` (`cursor/mise-waste-recovery-ctas-soft-seq-ready`)

## Change

- Managers can append non-zero signed `adjustment` ledger events from More → Adjust inventory with a required note and bounded reason codes (`found`, `lost`, `recount_delta`, `other`).
- Dedicated `requireInventoryAdjustment` / `queueInventoryAdjustment` path keeps ordinary count/receipt/waste/stockout validation non-negative-only.
- Stamps tip `OPERATOR_ADJUSTMENT_SOURCE` (`operator_adjustment`) so the existing source allowlist accepts the write.
- Soft-seq tip adaptation: client on-hand floor/ceiling preflight via tip `checkDecreasingInventoryFitsOnHand` / `checkIncreasingInventoryFitsOnHand` before queue (adjustment quantity is already canonical; native on-hand uses verified conversion).
- Fail-closed hub load gating, EN/ES/zh-Hans copy, route smoke, and tenant/hub safety pins.

## Soft contested / Alone-OK

- Soft contested tip paths: `app/(tabs)/more.tsx`, `app/_layout.tsx`, `i18n/catalog.ts`, `services/miseValidation.ts`, `services/application/deviceInventoryOutbox.ts`, hub/tenant safety tests, mobile route smoke.
- Keep tip soft-refresh / draft-preserve / MISE-004B / membershipless / Terms/Privacy/Support / hosted password reset / inventory item create / waste floor / receipt ceiling / waste recovery CTAs.
- Does not edit contested tip `app/inventory/[id].tsx` on-hand UI (guards reused from shared domain helper only).
- Distinct from usage ledger (#365) and retire-operator-count (#388).

## Verification plan (from source, not from a run)

- TS `assert.*` call sites in `tests/inventoryAdjustment.test.ts`: **15**.
- TS `assert.*` call sites in `tests/inventoryAdjustmentUi.test.ts`: **24**.
- Combined invent pin call sites: **39**.

## Verification results

- `npm run typecheck` — passed
- invent pins: `tests/inventoryAdjustment.test.ts` + `tests/inventoryAdjustmentUi.test.ts` — assert call sites from source **39** (15+24)
- `npm test` — 1985 total / 1985 pass / 0 fail (tip #1964 recorded 1977; +8 invent tests)
- `npm run security:static` / `security:backend` / `design:static` — passed

## Classification

Controlled pilot inventory integrity. Does not change App Store / founder blockers.  
Supersedes draft **#348** when this soft-seq PR merges; do not also merge #348.
