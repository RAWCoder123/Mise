# Soft-seq ready: purchase-line recorded_by evidence

Date: 2026-12-20 18:00Z  
Baseline tip: **#1770** `cursor/mise-purchase-line-supersede-target-evidence-soft-seq-ready` @ `31d4ab54`  
Branch: `cursor/mise-purchase-line-recorded-by-evidence-soft-seq-ready`  
Alone-OK superseded: **#1625** (`cursor/mise-purchase-line-recorded-by-evidence-ready`)  
Draft tip superseded: **#1292**

## Gap

`purchase_lines.recorded_by` is nullable so account-deletion anonymization can
clear only the deleted operator while preserving append-only business fields.
Hosted `private.append_purchase_line` stamps `auth.uid()`, but direct inserts
can mint unattributable purchase or credit history with `recorded_by` null.
Activity, netting, and audit analysis then cannot pin the row to an operator.

## Soft-seq recon

Cherry-picked `ab8263039d1ae2d5d2d1a315616eb78698a510d6` onto tip `#1770` with
clean auto-merge (zero file overlap with tip supersede-target / credit-memo /
credit-link / consistency_flags surfaces). Migration
`20261208050000_purchase_line_recorded_by_evidence.sql` already sorts after tip
`20261208040000_purchase_line_supersede_target_evidence.sql`; no forward-date
rename required. Tip pgTAP inserts already stamp a real `recorded_by`.

## Changes

- Domain helper `validatePurchaseLineRecordedByEvidence` (`missing_recorded_by`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL CHECK — that
  would block account-deletion anonymization UPDATEs)
- pgTAP plan=8 from assertion call sites

## Verification

- `npm run typecheck` — passed
- Focused: `tests/purchaseLineRecordedByEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **26**
- pgTAP plan from source: **8** (assertion call sites: **8**)
- `npm test` — 1061 total / 1054 pass / 0 fail / 7 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed

## Supersedes

- Alone-OK ready **#1625**
- Draft **#1292**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1770** → **this PR**.

## Out of scope

- Soft-seq of later ordered purchase recommendation supplier_order evidence #1687
- Contested receive stacks (#670 / #1108 / #1109)
- Re-inventing tip stack through #1770

Deploy the additive migration before hosted use.
