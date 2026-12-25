# Soft-seq ready: Square itemized returns (2026-12-20)

## Summary

Soft-seq ready-cut of alone-OK **#1616** (Ingest Square itemized returns into
POS sales planning; draft **#357**) onto tip **#1764**
(`cursor/mise-pos-sale-sold-at-soft-seq-ready` @ `19345eca`).

Ready branch HEAD is the tip of
`cursor/mise-pos-sale-returns-soft-seq-ready`.

## Problem

Square sync previously ignored `order.returns[].return_line_items`, so refunds
never reversed inventory depletion. Itemized returns must persist as positive
`quantity_sold` rows with `record_kind = 'return'` and signed quantity deltas in
depletion/planning.

## Change

- Additive migration `20261207200000_pos_sale_return_record_kind.sql`:
  `pos_sales.record_kind` (`sale` | `return`), Square sync base persists
  `record_kind`, `fetch_planning_sales` keeps returns as distinct rows
- Domain helper `posSaleQuantityDelta` wired through inventory prediction,
  historical demand, recipe baselines, and operational signals
- Square normalizer emits return rows (`square_{order}_return_{uid}`) with
  `sold_at` and `record_kind`

## Soft-seq recon

Cherry-picked `ae81c4a6` onto tip `#1764`. Manual conflict resolution in:

- `services/domain/miseDomain.ts` — keep tip sold_at depletion window; apply
  signed `posSaleQuantityDelta` inside that window
- `services/domain/operationalSignals.ts` — keep tip delivery-schedule imports
  and sold_at window; apply signed deltas; add optional `record_kind` on
  `OperationalSale`
- `services/miseValidation.ts` — keep both `sold_at` and `record_kind`
- `supabase/functions/_shared/square.ts` — keep both `sold_at` and
  `record_kind` on sale and return rows

Merged tip `sold_at` into the returns migration body so soft-seq does not
regress count-anchored depletion: sync coalesces `sold_at`, planning preserves
`provider_today` timed rows, and historical `return_rows` stay distinct.

## Supersedes

- Alone-OK ready **#1616** (`cursor/mise-pos-sale-returns-ready`)
- Draft **#357**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1764** → **this PR**. Prefer sequential soft-seq of **#1559**
(cash-refund diagnostics) after this, because it shares `pos_sales` / Square
sync / planning-sales surfaces.

## Verification

- `npm run typecheck` — passed
- Focused: `tests/posSaleReturns.test.ts`,
  `tests/posSaleSoldAt.test.ts`,
  `tests/squareBackend.test.ts` — **12/12**
- Assertion call sites counted from source (`posSaleReturns.test.ts`): **20**
- `npm test` — 1021 total / 1014 pass / 0 fail / 7 cancelled
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Out of scope

- Cash-only / unitemized Square refunds (#1559 / draft #362)
- Modifier return deltas
- Returns browse UI
- Contested receive stacks (#670 / #1108 / #1109)
- Re-inventing tip stack through #1764
