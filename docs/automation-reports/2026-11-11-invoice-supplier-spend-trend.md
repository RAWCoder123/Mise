# Invoice supplier spend trend

Date: 2026-12-19  
Branch: `cursor/mise-invoice-supplier-spend-soft-seq-ready`  
Soft-seq tip base: `cursor/mise-demo-purchase-line-seed-soft-seq-ready` (#1733)  
Alone-OK source: #1566 (`cursor/mise-invoice-supplier-spend-ready`)

## Gap

Orders hub “Supplier spend” charted only estimated sent-order cost. MISE-004C
already stores factual invoice extended prices; operators could otherwise trust
a chart that diverged from invoices.

## Change

- Domain: `buildInvoiceSupplierSpendTrend` nets current purchase-line signed
  extended prices by transaction date (credits reduce spend); skips superseded
  rows, foreign tenants, and currency mismatches.
- Domain: `resolveSupplierSpendTrend` prefers invoice evidence once ≥2 dated
  buckets exist; otherwise keeps the estimated sent-order series.
- Application: `fetchSupplierSpendTrend` loads purchase lines and returns
  `{ basis, points }`.
- UI/i18n: Orders spend subtitle and accessibility distinguish invoice vs
  estimated basis (EN/ES/ZH).
- Soft-seq recon keeps tip Orders delivery-evidence state alongside the new
  spend basis object.

## Alone-OK / merge order

Complementary consumer of existing ledger reads — not another purchase-line
browse/write tip. Merge **after** soft-seq demo seed (**#1733** / alone-OK
#1565). Then Ask Mise (#1567), credit attachments (#1568), aliases (#1569),
recipe unlink (#1570).

Supersedes alone-OK **#1566** and draft **#1255** (do not also merge those;
close when this soft-seq PR merges).

## Verification

- Focused `tests/supplierSpend.test.ts`
- `npm run typecheck`
- `npm test`
- `npm run security:static` / `security:backend` / `design:static`
