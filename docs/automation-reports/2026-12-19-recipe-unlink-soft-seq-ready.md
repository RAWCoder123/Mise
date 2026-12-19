# Soft-seq ready: recipe baseline unlink (2026-12-19)

## Intent

Soft-seq alone-OK **#1570** (Add manager recipe baseline unlink without
rewriting history) onto tip **#1737**
(`cursor/mise-purchase-line-item-key-aliases-soft-seq-ready`).

## Recon

- Cherry-picked `921f29a3`, `52094379`, and `37408a66` onto tip #1737.
- Auto-merge succeeded for tip hot files (`i18n/catalog.ts`, inventory
  application/repositories, operational-workflows, tenant_isolation,
  security tests) with no manual conflict markers.
- Additive migration `20260826120000_delete_recipe_mapping.sql` retained
  (timestamp precedes tip purchase-line migrations; service-owned unlink RPC
  only).
- `tenant_isolation` plan derived from source: tip `362` + **6** unlink
  assertion call sites → `368`.

## Supersedes

- Alone-OK #1570 (`cursor/mise-recipe-unlink-ready`)
- Draft #671 / conflicted older recipe-unlink cuts when still open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused unlink suite — **3/3** pass; assertion call sites from source: **20**
- `npm test` — 955 total / 948 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

… → **#1736** → **#1737** → **this PR** (recipe unlink soft-seq).

## Ready PR

- Soft-seq branch `cursor/mise-recipe-unlink-soft-seq-ready` @ `9b3c78408085ef2f1c9f018539cbacb37fcc46d9`
  stacked on tip #1737 `@ 8d3ada3d`.
