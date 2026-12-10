# Ready PR: purchase-unit operator quantities (soft-seq on receipt expiration)

- Date: 2026-12-10 20:00Z cron
- Ready PR branch: `cursor/mise-purchase-unit-operator-qty-ready`
- Draft closed-when-merged: **#1239**
- Also carries ready **#1539** / draft **#1237** (shared Log Delivery + Inventory detail + validation surface)
- Baseline: origin/main `78da7376` + #1539 tip `72674e8f`

## Gap

Inventory detail and Log Delivery showed on-hand in `item.unit` (for example lb)
but asked operators to type canonical g/ml/each. Entering `5` while reading
`24 lb on hand` wrote 5g — a silent undercount. Count sessions already convert
native `counted_quantity * canonical_quantity_per_unit` on approve; ad-hoc ops
must match that contract.

## Change

- Domain: `services/domain/inventoryOperatorQuantity.ts`
- Application: `queueInventoryPurchaseUnitOperation` converts purchase units,
  stamps purchase-unit evidence, and forwards optional receipt `expiresOn`
- Validation: `requireInventoryOperation` accepts purchase-unit evidence and
  optional lot use-by dating together
- UI: Inventory detail + Log Delivery use `item.unit` with purchase-unit hints
  and retain optional use-by dating from #1539
- EN / ES / zh-Hans copy

## Soft-seq

Soft-seq stacked on **#1539** (receipt expiration dating) because both touch
`app/inventory/[id].tsx`, `app/more/log-delivery.tsx`, `i18n/catalog.ts`, and
`services/miseValidation.ts`. This ready cut includes #1539 commits then applies
#1239 with a reconciled metadata boundary so purchase-unit evidence and
`expires_on` coexist.

Alone-OK vs tip stacks through #1687 (no shared BEFORE INSERT tip surface).
Preferred merge: this PR supersedes #1539; close #1237 / #1539 / #1239 when
merged. Do not also merge #1539 independently after this lands.

Leaves alone:

- Supplier-order Mark Received canonical posting (#392 / contested receive)
- Zero-quantity ledger reject (#1119 waiting on #1100)
- Tip stacks #1620–#1687

## Verification

- `npm run typecheck`
- focused `tests/inventoryOperatorQuantity.test.ts` + `tests/receiptExpiration.test.ts`
- `npm test`
- `npm run security:static` / `security:backend` / `design:static`
- Docker unavailable for `npm run supabase:test` when applicable (pgTAP for
  receipt expiration remains from #1539)
