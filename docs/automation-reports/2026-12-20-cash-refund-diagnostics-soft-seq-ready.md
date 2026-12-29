# Soft-seq ready: Square cash-refund diagnostics (2026-12-20)

## Summary

Soft-seq ready-cut of alone-OK **#1559** (Diagnose cash-only Square refunds
without reversing inventory; draft **#362**) onto tip **#1765**
(`cursor/mise-pos-sale-returns-soft-seq-ready` @ `46c25c5c`).

Ready branch HEAD is the tip of
`cursor/mise-cash-refund-diagnostics-soft-seq-ready`.

## Problem

Square sync previously left cash-drawer / non-itemized refunds invisible:
refund money present with no usable `returns[].return_line_items`, while
original sale rows continued to deplete inventory projections. Itemized returns
are owned by tip **#1765**; this slice must stay diagnostics-only and must not
auto-reverse stock.

## Change

- `classifyNonItemizedSquareRefund` / `searchSquareOrdersDetailed` detect refund
  money with zero usable return lines; `$0` comps stay silent; itemized returns
  remain classified as returns (not cash-only)
- Additive RPC stores bounded attention on `pos_integrations.settings` and
  `sales_imports.metadata` (service_role only)
- Sync + webhook record attention; sync response returns diagnostic counts
- Settings → POS surfaces durable warning (EN / ES / zh-Hans); demo sync seeds one
- No negative `pos_sales`, no inventory mutation from cash refunds
- Migration forward-dated past tip returns to
  `20261207210000_square_non_itemized_refund_attention.sql`

## Soft-seq recon

Cherry-picked `d4497a3c` + `49e8e0ba` onto tip `#1765`. Auto-merge succeeded
with no conflict markers. Tip itemized-return `record_kind` / `sold_at` paths
in `supabase/functions/_shared/square.ts` remain intact alongside cash-refund
classification (`countUsableReturnLineItems` short-circuits diagnostics when
itemized return lines exist).

Forward-dated migration `20261205130000` → `20261207210000` so soft-seq stacks
cleanly after tip `20261207200000_pos_sale_return_record_kind.sql`.

## Supersedes

- Alone-OK ready **#1559** (`cursor/mise-cash-refund-diagnostics-ready`)
- Draft **#362**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1765** → **this PR**.

## Verification

- `npm run typecheck` — passed
- Focused: `tests/squareNonItemizedRefunds.test.ts`,
  `tests/squareBackend.test.ts`,
  `tests/posSaleReturns.test.ts` — **17/17**
- Assertion call sites counted from source (`squareNonItemizedRefunds.test.ts`): **31**
- `npm test` — 1028 total / 1021 pass / 0 fail / 7 cancelled
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Out of scope

- Inventing inventory reverses for cash-only refunds
- Modifier return deltas
- Returns browse UI
- Contested receive stacks (#670 / #1108 / #1109)
- Re-inventing tip stack through #1765
