# Soft-seq ready: purchase-line item-key aliases (2026-12-19)

## Intent

Soft-seq alone-OK **#1569** (Allow managers to alias purchase-line item keys
for unmatched credits) onto tip **#1736**
(`cursor/mise-purchase-line-credit-attachments-soft-seq-ready`).

## Recon

- Cherry-picked `305a5b25` onto tip #1736.
- Manual unions for tip purchase-line browse/entry/correction/links/credit
  attachment surfaces with item-key alias rows, activity vocabulary,
  security/export inventories, repository contracts, demo seed/hydrate, smoke
  routes, and i18n (EN/ES/zh-Hans).
- Additive migration
  `supabase/migrations/20260905120000_mise_purchase_line_item_key_aliases.sql`
  retained (applies before credit-attachments `20260906120000` and remains the
  last `list_purchase_line_net_by_item` replacement).

## Supersedes

- Alone-OK #1569 (`cursor/mise-purchase-line-item-key-aliases-ready`)
- Draft #1252 (when still open)

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused alias suites — **12/12** pass; assertion call sites from source:
  **17 + 8 + 34**
- `npm test` — 951 total / 944 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

… → **#1735** → **#1736** → **this PR (#1737)** → then #1570 recipe unlink
(soft-seq next after tip recon).

## Ready PR

- **#1737** @ `PLACEHOLDER` on `cursor/mise-purchase-line-item-key-aliases-soft-seq-ready`
