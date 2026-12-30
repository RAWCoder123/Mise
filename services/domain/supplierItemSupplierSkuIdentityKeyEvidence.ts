/**
 * Structural audit evidence for supplier_items.supplier_sku identity keys.
 *
 * On current main, `public.supplier_items.supplier_sku` is nullable text with
 * no shape CHECK. Leading/trailing whitespace and whitespace-only values are
 * accepted. `supplier_items_operational_values_check` only requires non-empty
 * supplier_name / item_name / unit. Catalog browse and barcode/SKU matching
 * (open #218 / #1105) treat supplier_sku as an exact durable vendor catalog
 * identity. Trusted direct service_role / superuser inserts and updates,
 * fixtures, and future writers can still stamp padding and invent a durable
 * SKU identity that no longer exact-equals its trimmed twin used for catalog
 * lookup and barcode matching.
 *
 * This tip only fails closed when a non-null supplier_sku retains
 * leading/trailing whitespace. Null remains a valid unset SKU identity.
 * Length / ASCII-class / cntrl locale pins stay with their own tips
 * (including open #603). Feature writers on #218 /
 * `capture_inventory_item_supplier_sku` are not rewritten.
 */

/**
 * Domain rejection reason for a padded supplier-item supplier SKU.
 * Returns null when the value is null or already trimmed.
 */
export function validateSupplierItemSupplierSkuEvidence(input: {
  supplierSku: string | null;
}): string | null {
  if (input.supplierSku == null) return null;
  if (input.supplierSku !== input.supplierSku.trim()) {
    return "invalid_identity_key_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit supplier-item supplier SKU is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertSupplierItemSupplierSku(
  supplierSku: string | null
): string | null {
  const evidence = validateSupplierItemSupplierSkuEvidence({
    supplierSku
  });
  if (evidence) {
    throw new Error("Supplier item supplier SKU must be unpadded");
  }
  return supplierSku;
}
