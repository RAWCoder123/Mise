# Supplier item supplier_sku padded identity key evidence

Date: 2026-12-02  
Baseline: `origin/main` @ `78da7376`  
PR tip: Fail closed blank or padded supplier item supplier_sku identity keys

## Gap

`public.supplier_items.supplier_sku` is nullable text with no shape CHECK on
current main. Leading / trailing whitespace and whitespace-only values are
accepted. `supplier_items_operational_values_check` only requires non-empty
`supplier_name` / `item_name` / `unit`. Catalog browse and barcode/SKU matching
(open #218 / #1105) treat `supplier_sku` as an exact durable vendor catalog
identity, so padded values invent a durable SKU that no longer exact-equals its
trimmed twin.

## Fix

- Domain: `invalid_identity_key_shape` via
  `validateSupplierItemSupplierSkuEvidence` / `assertSupplierItemSupplierSku`
- Additive BEFORE INSERT OR UPDATE tip + NOT VALID CHECK requiring
  `supplier_sku is null or supplier_sku = btrim(supplier_sku)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite `capture_inventory_item_supplier_sku` (#218)
- Does not require `supplier_sku` (null remains valid)
- Does not cover supplier_name / item_name / unit / pack_size padding

## Alone-OK

Orthogonal to #1382–#1426. Soft additive with supplier_sku cntrl locale pin
#603 and feature PRs #218 / #1105 / #334.

## Verification

- `npm run typecheck` — passed
- focused suite 4/4 — passed
  (`supplierItemSupplierSkuPaddedIdentityKeyEvidence`)
- `npm test` → 687 / 680 pass / 0 fail / 7 cancelled
  (pre-existing `recalculationCycles` withTimeout hang)
- `npm run security:static` + `security:backend` + `design:static` — passed
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
