# Soft-seq ready cut: supplier item supplier_sku padded identity key evidence

Date: 2026-12-27 18:00Z  
Alone-OK / main tip superseded: **#1470** (ready re-cut of draft **#1427**)  
Soft-seq ready PR branch: `cursor/mise-supplier-sku-padded-soft-seq-ready`  
Stacked on tip **#1865** @ `33de4c56` (`cursor/mise-action-trigger-type-padded-soft-seq-ready`)  
Feature commit: cherry-pick of `a4f52355` with tip recon → `b1843166`

## Gap

`public.supplier_items.supplier_sku` is nullable text with no shape CHECK on
current main. Leading/trailing whitespace and whitespace-only values are
accepted. `supplier_items_operational_values_check` only requires non-empty
`supplier_name` / `item_name` / `unit`. Catalog browse and barcode/SKU matching
(open #218 / #1105) treat `supplier_sku` as an exact durable vendor catalog
identity, so padded values invent a durable SKU that no longer exact-equals its
trimmed twin.

## Soft-seq recon

- Cherry-pick of `a4f52355` applied cleanly onto tip **#1865** (no conflicts;
  tip inventory ledger / mise-action trigger_type / supplier-confirmation files
  untouched).
- Migration `20261202100000` →
  `20261211120000_supplier_item_supplier_sku_padded_identity_key_evidence.sql`
  past tip mise action trigger_type padded `20261211110000`.
- Dedicated TS suite migration path updated to the renamed file.
- No tip fixture stamps required: null remains valid; trimmed SKUs already
  accepted; `capture_inventory_item_supplier_sku` (#218) not rewritten.

## Alone-OK

Orthogonal to tip stack through #1865 (mise action trigger_type padded /
supplier confirmation padded / inventory actor_user_id / transfer-reason /
other-reason note / padded inventory identity / blank source_reference / source
allowlists) and to unique-key tip #1469 / draft #1428. Soft additive with
supplier_sku cntrl locale pin #603 and feature PRs #218 / #1105 / #334. Leave
alone stockout reason #1541 (needs UI #366), receive #670/#1108–#1109, and
approval pairing #1365/#1366.

## Verification

- `npm run typecheck` — passed
- dedicated `supplierItemSupplierSkuPaddedIdentityKeyEvidence` suite — 4/4 passed
- related padded / identity-key suites — 20/20 passed
- `npm test` — 1502 total / 1495 pass / 0 fail / 7 cancelled (pre-existing
  `recalculationCycles` withTimeout hang; open #1183)
- `npm run security:static` / `security:backend` — passed
- `npm run design:static` — passed
- Assertion call sites from source (TS `assert.*` dedicated suite): **33**
- pgTAP plan=11 committed from assertion call sites (Docker unavailable here)

## Suggested merge order

… → **#1865** → this soft-seq PR (close #1470/#1427 when this lands; do not also
merge #1470; this already includes #1865…#1690).
