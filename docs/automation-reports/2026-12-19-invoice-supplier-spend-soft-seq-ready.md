# Soft-seq ready: invoice supplier spend (2026-12-19)

## Intent

Soft-seq alone-OK **#1566** (Ground Orders supplier spend on invoice purchase
lines) onto tip **#1733**
(`cursor/mise-demo-purchase-line-seed-soft-seq-ready`).

## Recon

- Cherry-picked `1f033216` onto tip #1733.
- Conflict in `app/(tabs)/orders.tsx`: tip owns delivery-evidence state for
  sent/history lanes. Soft-seq kept `orderDeliveryEvidence` and adopted the
  `{ basis, points }` spend trend object plus invoice/estimated subtitle keys.
- No migration.

## Supersedes

- Alone-OK #1566 (`cursor/mise-invoice-supplier-spend-ready`)
- Draft #1255 (when still open)

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused `tests/supplierSpend.test.ts` — **6/6** pass; assertion call sites
  from source: **9**
- `npm test` — 920 total / 913 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

… → **#1732** → **#1733** → **this PR** → then #1567 Ask Mise / #1568 attach /
#1569 aliases / #1570 recipe unlink (soft-seq next after tip recon).
