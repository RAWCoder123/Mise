# Soft-seq ready: demo purchase-line seed (2026-12-19)

## Intent

Soft-seq alone-OK **#1565** (Seed demo purchase lines for MISE-004C ledger
workflows) onto tip **#1732**
(`cursor/mise-purchase-line-correction-soft-seq-ready`).

## Recon

- Cherry-picked `912dcaca` onto tip #1732.
- Conflict in `services/demo/replaceableDemoData.ts`: tip already owned demo
  schema **14** for storage locations / station balances and
  `purchaseLineItemLinks`. Soft-seq bumps purchase-line seeding to schema
  **15**, keeps tip links mirror, and seeds ledger + attention activity on
  fresh workspaces.
- Upgrade fills empty ledgers only when `schema_version < 15`; post-15 empty
  arrays stay empty (no reseed loop).

## Supersedes

- Alone-OK #1565 (`cursor/mise-demo-purchase-line-seed-ready`)
- Draft #1254 (when still open)

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused `tests/demoPurchaseLineSeed.test.ts` — **2/2** pass; assertion call
  sites from source: **16**
- `npm test` — 916 total / 909 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

… → **#1729** → **#1730** → **#1731** → **#1732** → **this PR** → then
#1566 spend / #1567 Ask Mise / #1568 attach / #1569 aliases / #1570 recipe
unlink (soft-seq next after tip recon).
