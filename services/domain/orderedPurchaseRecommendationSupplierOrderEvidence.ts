/**
 * Structural audit evidence for ordered purchase-recommendation supplier-order
 * linkage on INSERT.
 *
 * `public.purchase_recommendations.supplier_order_id` is nullable so pending /
 * approved / dismissed rows legitimately leave it null until approve links a
 * draft supplier order. Hosted send writers never INSERT status='ordered':
 * they UPDATE approved rows that already carry `supplier_order_id` when the
 * supplier order is marked sent. Soft table constraints do not require a
 * non-null supplier order when status is already ordered.
 *
 * On current main, any INSERT that reaches the table can still mint
 * status='ordered' with null `supplier_order_id` — an ordered claim Activity /
 * audit analysis cannot attribute to a durable supplier order. Authenticated
 * client DML is already revoked; service_role / SECURITY DEFINER / direct
 * INSERT paths still reach the table. Pending recommendation writers INSERT
 * pending with null supplier_order_id; no fixture currently INSERTs ordered.
 *
 * This tip fails closed on INSERT when status is already `ordered` without a
 * non-null `supplier_order_id`. It does not restore a table-level NOT NULL /
 * ordered-implies-order CHECK (that would also force supplier_order_id on
 * UPDATE paths outside this tip's INSERT boundary and couple to the rejected
 * approved-without-supplier_order_id tip), rewrite send / approve writers
 * (they UPDATE approved rows already linked), or require supplier_order_id when
 * status is still pending, approved, or dismissed. Orthogonal to tip stacks
 * through #1686, including purchase-recommendation approval pairing tips
 * #1365/#1366. Soft contested merge: none.
 */

function hasUuid(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

/**
 * Domain rejection reason for missing supplier-order linkage on an ordered
 * purchase-recommendation insert. Returns null when status is not ordered, or
 * when a non-empty supplier_order_id is present. Matches the SQL tip predicate
 * keyed on status.
 */
export function validateOrderedPurchaseRecommendationSupplierOrderEvidence(input: {
  status?: string | null;
  supplierOrderId?: string | null;
}): string | null {
  if (input.status !== "ordered") {
    return null;
  }
  if (!hasUuid(input.supplierOrderId)) {
    return "missing_supplier_order_id";
  }
  return null;
}
