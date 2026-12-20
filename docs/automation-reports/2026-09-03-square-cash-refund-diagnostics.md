# Cash-only / non-itemized Square refund diagnostics

Date: 2026-12-20  
Branch: `cursor/mise-cash-refund-diagnostics-soft-seq-ready`  
Soft-seq base: tip **#1765** (`cursor/mise-pos-sale-returns-soft-seq-ready` @ `46c25c5c`)  
Supersedes alone-OK ready **#1559** / draft **#362**

## Gap

Square sync ingested sale line items only. Cash-drawer or otherwise non-itemized
refunds (refund money present, no usable `returns[].return_line_items`) stayed
invisible while original sale rows continued to deplete inventory projections.
Itemized returns remain owned by open #357; this slice does not auto-reverse stock.

## Slice

- `classifyNonItemizedSquareRefund` / `searchSquareOrdersDetailed` detect refund
  money with zero usable return lines; `$0` comps stay silent
- Additive RPC stores bounded attention on `pos_integrations.settings` and
  `sales_imports.metadata` (service_role only; private + public grants match
  existing Square sync wrappers)
- Sync + webhook record attention; sync response returns diagnostic counts
- Settings → POS surfaces durable warning (EN / ES / zh-Hans); demo sync seeds one
- No negative `pos_sales`, no inventory mutation from cash refunds
- Migration forward-dated past tip returns to
  `20261207210000_square_non_itemized_refund_attention.sql`

## Soft-seq

Stacked on tip itemized returns (#1765). Cash-refund classification short-circuits
when usable `return_line_items` exist so tip `record_kind = 'return'` rows are
not double-flagged as cash-only attention.

## Verification

- `npm run typecheck` — passed
- focused Square refund/return files — 17/17
- Assertion call sites from source (`squareNonItemizedRefunds.test.ts`): **31**
- `npm test` — 1028 total / 1021 pass / 0 fail / 7 cancelled
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready diagnostics. Close #1559/#362 when this soft-seq merges.
Report: `docs/automation-reports/2026-12-20-cash-refund-diagnostics-soft-seq-ready.md`
