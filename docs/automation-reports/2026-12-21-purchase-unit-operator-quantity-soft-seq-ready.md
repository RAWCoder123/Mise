# Purchase-unit operator quantity soft-seq ready (2026-12-21)

## Summary

Soft-seq ready-cut of alone-OK **#1688** (Accept purchase-unit quantities on
ad-hoc inventory ops; draft **#1239**) onto tip **#1779**
(`cursor/mise-outreach-campaign-paused-activated-at-evidence-soft-seq-ready`
@ `5c3e8ff0`).

Operators were typing purchase-unit amounts (lb/case) into a canonical g/ml/each
field, causing silent undercounts. Ad-hoc inventory ops now convert purchase
units like count sessions do, and stamp purchase-unit evidence on the ledger
event.

## Tip recon

- Tip already includes receipt expiration dating (`20261110200000`) and station
  attribution on waste/receive. Soft-seq preserves both beside purchase-unit
  evidence.
- Tip excludes operator `count` (audited count sessions only). Soft-seq
  `queueInventoryPurchaseUnitOperation` accepts `receipt | waste | stockout`
  only — no count regression.
- Tip already shows `inventory.ops.canonicalConversion`; quantity fields now
  collect `item.unit` / `selected.unit` instead of canonical unit labels.
- Alone ready **#1688** also carried older receipt-expiration commits that tip
  already holds under a renamed migration; those commits were not re-applied.

## Change

- Domain: `services/domain/inventoryOperatorQuantity.ts`
- Application: `queueInventoryPurchaseUnitOperation` converts purchase units,
  stamps evidence, forwards optional `expiresOn` + `storageLocationId`
- Validation: purchase-unit evidence coexists with `expires_on` and
  `storage_location_id` in one metadata builder
- UI: Inventory detail + Log Delivery use purchase-unit quantity labels
- EN / ES / zh-Hans copy

## Soft-seq

Preferred merge: this PR supersedes **#1688**. Close **#1239** / **#1237** /
**#1539** when the tip stack that already holds receipt expiration merges, and
close **#1688** when this soft-seq merges. Do not also merge #1688 independently
after this lands.

Alone-OK vs tip stacks through #1779. Leaves contested receive
(#670 / #1108–#1109), transport-reasons **#1689**, and leave-alone approval
pairing (#1365 / #1366) alone.

## Verification

- Assertion call sites from source (TS `assert.*`): **32**
- Focused `inventoryOperatorQuantity` tests: **9/9**
- `npm run typecheck` — passed
- `npm test` — 1102 total / 1095 pass / 0 fail / 7 cancelled (inherited `withTimeout` flakiness; unchanged by this tip)
- `npm run security:static` / `security:backend` / `design:static` — passed

## Close when merged

- Ready **#1688**
- Draft **#1239**
