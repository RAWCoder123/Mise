# Cash-only / non-itemized Square refund diagnostics

Date: 2026-12-05  
Branch: `cursor/mise-cash-refund-diagnostics-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #362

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
- Migration forward-dated to `20261205130000_square_non_itemized_refund_attention.sql`

## Alone-OK

Orthogonal to itemized Square returns (#357), POS depletion-skip browse (#359),
inventory evidence allowlists (#1536–#1558), and purchase-line tips. Diagnostics
only — does not invent inventory reverses.

## Verification

- `npm run typecheck` — passed
- focused Square refund files — 13/13 passed (`squareNonItemizedRefunds` + `squareBackend`)
- `npm test` — 683 passed / 0 failed / 7 cancelled inherited
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable; no dedicated pgTAP file in this tip

## Classification

Controlled pilot-ready diagnostics. Close #362 when merged.
