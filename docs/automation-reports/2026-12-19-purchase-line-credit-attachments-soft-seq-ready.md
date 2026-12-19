# Soft-seq ready: purchase-line credit attachments (2026-12-19)

## Intent

Soft-seq alone-OK **#1568** (Allow managers to attach unlinked invoice credits
to purchase lines) onto tip **#1735**
(`cursor/mise-ask-mise-invoice-purchase-evidence-soft-seq-ready`).

## Recon

- Cherry-picked `84e6bff8` onto tip #1735.
- Manual unions for tip purchase-line browse/entry/correction/links surfaces
  with credit-attachment rows, activity vocabulary, security/export
  inventories, repository contracts, demo seed/hydrate, and i18n (EN/ES/zh-Hans).
- Additive migration
  `supabase/migrations/20260906120000_mise_purchase_line_credit_attachments.sql`
  retained (depends only on the MISE-004C ledger; timestamp sits before tip
  item-link migrations).

## Supersedes

- Alone-OK #1568 (`cursor/mise-purchase-line-credit-attachments-ready`)
- Draft #1257 (when still open)

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused credit-attachment suites — **13/13** pass; assertion call sites from
  source: **15 + 16 + 36**
- `npm test` — 939 total / 932 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

… → **#1734** → **#1735** → **this PR** → then #1569 item-key aliases /
#1570 recipe unlink (soft-seq next after tip recon).

## Ready PR

- **#1736** @ `790fbad2` on `cursor/mise-purchase-line-credit-attachments-soft-seq-ready`
