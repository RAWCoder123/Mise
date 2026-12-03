/**
 * Structural audit evidence for supplier_items unique-key identity columns.
 *
 * On current main, `public.supplier_items.supplier_name`, `item_name`, and
 * `unit` participate in `unique (restaurant_id, supplier_name, item_name,
 * unit)`. `supplier_items_operational_values_check` only requires
 * `length(trim(...)) > 0` for those three columns, so leading/trailing
 * whitespace around non-empty content is accepted. Direct service_role /
 * superuser inserts and updates, fixtures, and future writers can therefore
 * stamp padded twins that exact-differ from their trimmed logical catalog
 * identity and bypass the unique constraint while remaining operationally
 * non-empty.
 *
 * This tip fails closed when any of the three unique-key columns retains
 * leading/trailing whitespace. Null is not in scope: all three columns are
 * NOT NULL. Length / ASCII-class / cntrl locale pins and nullable
 * `supplier_sku` padding stay with their own tips (including open #605 and
 * #1427). Existing supplier catalog writers are not rewritten.
 */

/**
 * Domain rejection reason for a padded supplier-item supplier name.
 * Returns null when the value is already trimmed.
 */
export function validateSupplierItemSupplierNameEvidence(input: {
  supplierName: string;
}): string | null {
  if (input.supplierName !== input.supplierName.trim()) {
    return "invalid_identity_key_shape";
  }
  return null;
}

/**
 * Domain rejection reason for a padded supplier-item item name.
 * Returns null when the value is already trimmed.
 */
export function validateSupplierItemItemNameEvidence(input: {
  itemName: string;
}): string | null {
  if (input.itemName !== input.itemName.trim()) {
    return "invalid_identity_key_shape";
  }
  return null;
}

/**
 * Domain rejection reason for a padded supplier-item unit.
 * Returns null when the value is already trimmed.
 */
export function validateSupplierItemUnitEvidence(input: {
  unit: string;
}): string | null {
  if (input.unit !== input.unit.trim()) {
    return "invalid_identity_key_shape";
  }
  return null;
}

/**
 * Fail closed when a supplier-item supplier name is padded.
 * Matches the hosted DB tip exception shape.
 */
export function assertSupplierItemSupplierName(supplierName: string): string {
  const evidence = validateSupplierItemSupplierNameEvidence({ supplierName });
  if (evidence) {
    throw new Error("Supplier item supplier name must be unpadded");
  }
  return supplierName;
}

/**
 * Fail closed when a supplier-item item name is padded.
 * Matches the hosted DB tip exception shape.
 */
export function assertSupplierItemItemName(itemName: string): string {
  const evidence = validateSupplierItemItemNameEvidence({ itemName });
  if (evidence) {
    throw new Error("Supplier item item name must be unpadded");
  }
  return itemName;
}

/**
 * Fail closed when a supplier-item unit is padded.
 * Matches the hosted DB tip exception shape.
 */
export function assertSupplierItemUnit(unit: string): string {
  const evidence = validateSupplierItemUnitEvidence({ unit });
  if (evidence) {
    throw new Error("Supplier item unit must be unpadded");
  }
  return unit;
}
