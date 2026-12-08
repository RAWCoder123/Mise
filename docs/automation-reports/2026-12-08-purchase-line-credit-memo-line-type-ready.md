# Ready cut: purchase-line credit_memo line_type evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-purchase-line-credit-memo-line-type-ready`  
Ready re-cut of draft **#1289**

## Gap

`purchase_lines.source = 'credit_memo'` and `line_type` are independently
allowlisted. Direct inserts (and RPC paths that skip product normalize) can
stamp `credit_memo` + `purchase`, forging positive signed spend into a
credit-memo document's idempotency space.

Invoice / order_confirmation / manual_entry may still carry credit lines. This
tip is one-way only: `credit_memo => credit`.

## Change

- Domain helper `validatePurchaseLineCreditMemoLineTypeEvidence`
- Additive migration `20261208030000_purchase_line_credit_memo_line_type_evidence.sql`
  (forward-dated past `20261208020000` credit-link target tip)
- BEFORE INSERT tip + NOT VALID CHECK
- pgTAP plan=10 from assertion call sites

## Alone-OK

Orthogonal to purchase-line UI stack #1560–#1569, padded-identity ready-cuts
#1518–#1521, inventory ledger provenance #1618–#1619, canonical receipt #1620,
consistency_flags #1621/#1287, and credit-link target #1622/#1288.
Soft-sequential preferred if another `purchase_lines` BEFORE INSERT tip merges
first. Avoids contested receive #670/#1108/#1109.

## Verification

- `npm run typecheck` — passed
- focused suite — 7/7 passed (pgTAP plan=10 from assertion call sites)
- `npm test` — 683 pass / 0 fail / 7 cancelled (inherited)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment

## Close when merged

Close draft **#1289**.

Deploy the additive migration before hosted use.
