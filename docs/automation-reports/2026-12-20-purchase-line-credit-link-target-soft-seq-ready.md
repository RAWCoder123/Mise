# Soft-seq ready: purchase-line credit link target evidence (2026-12-20)

## Summary

Soft-seq ready-cut of alone-OK **#1622** (Fail closed invalid purchase-line
credit link targets; draft **#1288**) onto tip **#1767**
(`cursor/mise-purchase-line-consistency-flags-soft-seq-ready` @ `8560608f`).

Ready branch HEAD is the tip of
`cursor/mise-purchase-line-credit-link-target-soft-seq-ready`.

## Problem

`purchase_lines.credits_line_id` can be stamped onto another credit or a
cross-supplier purchase via direct inserts that satisfy only the existing
self/credit-type CHECKs and restaurant FK. Hosted `append_purchase_line`
checks tenant + supplier_scope existence but not `line_type = 'purchase'`.
Netting and unmatched-credit findings then treat that forged link as durable
document evidence.

## Change

- Domain helper `validatePurchaseLineCreditLinkTargetEvidence`
- Additive migration `20261208020000_purchase_line_credit_link_target_evidence.sql`
- BEFORE INSERT tip reconstructing `coalesce(supplier_id, nil UUID)` because
  generated `supplier_scope` is unavailable in BEFORE INSERT
- pgTAP plan=11 from assertion call sites

## Soft-seq recon

Cherry-picked `5afce230790dfe04fbd3d2c6f4cbf36357d1fdfb` onto tip `#1767` with
clean auto-merge (zero file overlap with tip consistency_flags / cash-refund /
POS surfaces). Migration timestamp `20261208020000` already sorts after tip
`20261208010000_purchase_line_consistency_flags_evidence.sql`; no forward-date
rename required.

## Supersedes

- Alone-OK ready **#1622** (`cursor/mise-purchase-line-credit-link-target-ready`)
- Draft **#1288**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1767** → **this PR**.

## Verification

- `npm run typecheck` — passed
- Focused: `tests/purchaseLineCreditLinkTargetEvidence.test.ts` — **11/11**
- Assertion call sites counted from source
  (`tests/purchaseLineCreditLinkTargetEvidence.test.ts`): **29**
- pgTAP plan counted from source
  (`supabase/tests/database/purchase_line_credit_link_target_evidence.test.sql`): **11**
- `npm test` — 1043 total / 1036 pass / 0 fail / 7 cancelled
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Out of scope

- Purchase-line UI browse / manual entry / credit attachment stacks
- Contested receive stacks (#670 / #1108 / #1109)
- Soft-seq of later purchase-line evidence tips #1623–#1625 (credit-memo line
  type, supersede target, recorded_by)
- Re-inventing tip stack through #1767
