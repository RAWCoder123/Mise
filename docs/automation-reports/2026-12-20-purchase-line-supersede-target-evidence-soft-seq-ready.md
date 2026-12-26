# Soft-seq ready: purchase-line supersede target evidence

Date: 2026-12-20 17:00Z  
Baseline tip: **#1769** `cursor/mise-purchase-line-credit-memo-line-type-soft-seq-ready` @ `f8ef9023`  
Branch: `cursor/mise-purchase-line-supersede-target-evidence-soft-seq-ready`  
Alone-OK superseded: **#1624** (`cursor/mise-purchase-line-supersede-target-evidence-ready`)  
Draft tip superseded: **#1290**

## Gap

`purchase_lines.supersedes_line_id` soft CHECKs only require same-restaurant
FK, non-self, and `revision > 0`. Hosted `supersede_purchase_line` inherits
supplier, document, line index, line type, and contiguous revision, but
direct inserts can forge a successor onto the wrong identity inside the same
restaurant. Netting then hides the real purchase history.

## Soft-seq recon

Cherry-picked `0c2a756a469b85353d0ba6074d86181d4fa25e7c` onto tip `#1769` with
clean auto-merge (zero file overlap with tip credit-memo / credit-link /
consistency_flags / cash-refund / POS surfaces). Migration
`20261208040000_purchase_line_supersede_target_evidence.sql` already sorts
after tip `20261208030000_purchase_line_credit_memo_line_type_evidence.sql`;
no forward-date rename required.

## Changes

- Domain helper `validatePurchaseLineSupersedeTargetEvidence`
- Additive BEFORE INSERT tip reconstructing `coalesce(supplier_id, nil UUID)`
- No table CHECK (cross-row identity; same shape as credit-link target tip)
- pgTAP plan=12 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/purchaseLineSupersedeTargetEvidence.test.ts` — **7/7**
- Assertion call sites from source (TS `assert.*`): **33**
- pgTAP plan from source: **12** (assertion call sites: **12**)
- `npm test` — 1057 total / 1050 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed

## Supersedes

- Alone-OK ready **#1624**
- Draft **#1290**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1769** → **this PR**.

## Out of scope

- Soft-seq of later purchase-line evidence tip #1625
- Ordered purchase recommendation supplier_order evidence #1687
- Contested receive stacks (#670 / #1108 / #1109)
- Re-inventing tip stack through #1769

Deploy the additive migration before hosted use.
