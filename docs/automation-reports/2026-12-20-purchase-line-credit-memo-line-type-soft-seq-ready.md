# Soft-seq ready: purchase-line credit_memo line_type evidence

Date: 2026-12-20 16:00Z  
Baseline tip: **#1768** `cursor/mise-purchase-line-credit-link-target-soft-seq-ready` @ `7f6526d4`  
Branch: `cursor/mise-purchase-line-credit-memo-line-type-soft-seq-ready`  
Alone-OK superseded: **#1623** (`cursor/mise-purchase-line-credit-memo-line-type-ready`)  
Draft tip superseded: **#1289**

## Gap

`purchase_lines.source = 'credit_memo'` and `line_type` are independently
allowlisted. Direct inserts (and RPC paths that skip product normalize) can
stamp `credit_memo` + `purchase`, forging positive signed spend into a
credit-memo document's idempotency space.

Invoice / order_confirmation / manual_entry may still carry credit lines. This
tip is one-way only: `credit_memo => credit`.

## Soft-seq recon

Cherry-picked `01355b08fe339e38e4b522b1065c46d8f975262b` onto tip `#1768` with
clean auto-merge (zero file overlap with tip credit-link / consistency_flags /
cash-refund / POS surfaces). Migration
`20261208030000_purchase_line_credit_memo_line_type_evidence.sql` already sorts
after tip `20261208020000_purchase_line_credit_link_target_evidence.sql`; no
forward-date rename required.

## Changes

- Domain helper `validatePurchaseLineCreditMemoLineTypeEvidence`
- Additive BEFORE INSERT tip + NOT VALID CHECK
- pgTAP plan=10 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/purchaseLineCreditMemoLineTypeEvidence.test.ts` — **7/7**
- Assertion call sites from source (TS `assert.*`): **26**
- pgTAP plan from source: **10** (assertion call sites: **10**)
- `npm test` — 1050 total / 1043 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed

## Supersedes

- Alone-OK ready **#1623**
- Draft **#1289**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1768** → **this PR**.

## Out of scope

- Soft-seq of later purchase-line evidence tips #1624–#1625
- Contested receive stacks (#670 / #1108 / #1109)
- Re-inventing tip stack through #1768

Deploy the additive migration before hosted use.
