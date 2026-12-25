# Soft-seq ready: purchase-line consistency_flags evidence (2026-12-20)

## Summary

Soft-seq ready-cut of alone-OK **#1621** (Fail closed mismatched purchase-line
consistency_flags; draft **#1287**) onto tip **#1766**
(`cursor/mise-cash-refund-diagnostics-soft-seq-ready` @ `9b80a329`).

Ready branch HEAD is the tip of
`cursor/mise-purchase-line-consistency-flags-soft-seq-ready`.

## Problem

`purchase_lines.consistency_flags` are allowlist-bounded but not reconstructed
from recorded line evidence. Direct inserts can forge empty flags over a
price/unit contradiction (hiding under `confirmed`) or invent downgrade flags
on a clean line. Confidence ceilings and activity downgrade summaries trust
the stored array.

## Change

- Domain helper `validatePurchaseLineConsistencyFlagsEvidence`
- Product `normalizePurchaseLineInput` contract pin against durable stored-shape
  reconstruction
- Additive migration `20261208010000_purchase_line_consistency_flags_evidence.sql`
- BEFORE INSERT tip + NOT VALID CHECK `purchase_lines_consistency_flags_match_check`
- pgTAP plan=12 from assertion call sites

## Soft-seq recon

Cherry-picked `f7bb4839de0b` onto tip `#1766` with clean auto-merge (zero file
overlap with tip POS/cash-refund surfaces). Migration timestamp
`20261208010000` already sorts after tip
`20261207210000_square_non_itemized_refund_attention.sql`; no forward-date
rename required.

## Supersedes

- Alone-OK ready **#1621** (`cursor/mise-purchase-line-consistency-flags-ready`)
- Draft **#1287**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1766** → **this PR**.

## Verification

- `npm run typecheck` — passed
- Focused: `tests/purchaseLineConsistencyFlagsEvidence.test.ts` — **4/4**
- Assertion call sites counted from source
  (`tests/purchaseLineConsistencyFlagsEvidence.test.ts`): **23**
- pgTAP plan counted from source
  (`supabase/tests/database/purchase_line_consistency_flags_evidence.test.sql`): **12**
- `npm test` — 1032 total / 1025 pass / 0 fail / 7 cancelled
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Out of scope

- Purchase-line UI browse / manual entry / credit attachment stacks
- Contested receive stacks (#670 / #1108 / #1109)
- Soft-seq of later purchase-line evidence tips #1622–#1625 (credit link,
  credit-memo line type, supersede target, recorded_by)
- Re-inventing tip stack through #1766
