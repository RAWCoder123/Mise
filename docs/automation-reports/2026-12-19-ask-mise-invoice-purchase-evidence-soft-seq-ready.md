# Soft-seq ready: Ask Mise invoice purchase evidence (2026-12-19)

## Intent

Soft-seq alone-OK **#1567** (Ground Ask Mise invoice spend on purchase-line
ledger nets) onto tip **#1734**
(`cursor/mise-invoice-supplier-spend-soft-seq-ready`).

## Recon

- Cherry-picked `8224bfe2` onto tip #1734.
- Auto-merged `i18n/catalog.ts` with no manual conflict resolution.
- No migration. Tip already exports `fetchPurchaseLineNetByItem` via
  `services/miseService.ts` → `application/purchaseLines`.

## Supersedes

- Alone-OK #1567 (`cursor/mise-ask-mise-invoice-purchase-evidence-ready`)
- Draft #1256 (when still open)

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused `tests/askMisePurchaseEvidence.test.ts` — **6/6** pass; assertion
  call sites from source: **32**
- `npm test` — 926 total / 919 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

… → **#1733** → **#1734** → **this PR** → then #1568 credit attachments /
#1569 item-key aliases / #1570 recipe unlink (soft-seq next after tip recon).
