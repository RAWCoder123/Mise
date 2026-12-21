# Soft-seq ready: POS sale sold_at anchoring (2026-12-20)

## Summary

Soft-seq ready-cut of alone-OK **#1615** (Anchor same-day POS depletion to
provider sold_at; draft **#360**) onto tip **#1763**
(`cursor/mise-pos-depletion-diagnostics-soft-seq-ready` @ `d3f5e066`).

Ready branch HEAD is the tip of
`cursor/mise-pos-sale-sold-at-soft-seq-ready`.

## Problem

After a midday verified count, day-resolution POS demand currently stops moving
projected on-hand for the rest of the day — including afternoon sales the count
never observed. Provider `closed_at` must persist as `pos_sales.sold_at` so
same-day depletion only includes sales strictly after the count.

## Change

- Additive migration `20261126210000_pos_sales_sold_at.sql`: `pos_sales.sold_at`,
  Square sync base persists/coalesces sold_at, `fetch_planning_sales` keeps
  today's timed rows
- Domain: `saleEffectiveAt` + `isSaleInDepletionWindow`; wired through
  `buildInventoryPrediction` and `calculateOperationalSignals`
- Square normalizer emits `sold_at`; demo sales carry/roll clock time
- Date-only same-day POS rows stay fail-closed unattributed

## Soft-seq recon

Cherry-picked `48b9bbee` onto tip `#1763`. Auto-merged domain, demo, validation,
types, and inventory-count tests with tip expansions — no manual conflict
markers.

Forward-dated additive migration
`20260902220000_pos_sales_sold_at.sql` → `20261126210000_pos_sales_sold_at.sql`
so it runs after tip ledger/evidence migrations ending at `20261126200000`.
Updated `tests/posSaleSoldAt.test.ts` migration path pin to match.

Tip does not rewrite `service_apply_square_sync_result_mise_003a_base` or
`fetch_planning_sales` after MISE-003A / provider-identity follow-up, so the
sold_at bodies remain authoritative as of tip.

## Supersedes

- Alone-OK ready **#1615** (`cursor/mise-pos-sale-sold-at-ready`)
- Draft **#360**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1763** → **this PR**. Prefer sequential soft-seq of **#1616** (itemized
returns) and **#1559** (cash-refund diagnostics) after this, because they share
`pos_sales` / Square sync / planning-sales surfaces.

## Verification

- `npm run typecheck` — passed
- Focused: `tests/posSaleSoldAt.test.ts`,
  `tests/authoritativeInventoryCount.test.ts`,
  `tests/squareBackend.test.ts` — **50/50**
- Assertion call sites counted from source (`posSaleSoldAt.test.ts`): **15**
- `npm test` — 1017 total / 1010 pass / 0 fail / 7 cancelled
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Out of scope

- Reintroducing `last_counted_at` (#131)
- Cash-only / unitemized Square refunds (#1559)
- Itemized Square returns (#1616)
- Contested receive stacks (#670 / #1108–#1109)
- Purchase-pattern quantity feedback
- Re-inventing tip stack through #1763
