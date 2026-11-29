/**
 * Structural audit evidence for supplier-order purchase-authority evaluation
 * time when non-empty per-line purchase authority is already present.
 *
 * `public.supplier_orders.purchase_authority` is NOT NULL with default `{}`
 * because draft orders legitimately open with an empty authority map until a
 * later approve path merges per-recommendation authority. Soft table
 * constraints only validate the jsonb object shape / size; they do not require
 * `purchase_authority_evaluated_at` whenever authority content is already
 * stamped.
 *
 * Hosted approve writers INSERT a new draft with `purchase_authority = '{}'`
 * and a non-null `purchase_authority_evaluated_at`, then UPDATE the same row to
 * merge non-empty per-line authority together with the same evaluation time.
 * Existing fixtures INSERT draft / sent / completed rows with the empty
 * default and null evaluation time.
 *
 * On current main, any INSERT that reaches the table can still mint a
 * non-empty `purchase_authority` object with `purchase_authority_evaluated_at`
 * null — authority content that audit analysis cannot place onto an evaluation
 * time.
 *
 * Authenticated client DML is revoked, and MISE-003B also revoked
 * service_role INSERT/UPDATE/DELETE on supplier_orders. Table-owner and
 * SECURITY DEFINER writers can still mint timeless non-empty authority
 * content directly on INSERT.
 *
 * This tip fails closed on INSERT when `purchase_authority` is a non-empty
 * jsonb object and `purchase_authority_evaluated_at` is null. It does not
 * restore a table-level empty-implies-time CHECK (that would expand beyond
 * this INSERT-only tip boundary), rewrite approve / send writers, or require
 * evaluation time when purchase_authority is still `{}`. Empty `{}` inserts
 * with a non-null evaluation time remain allowed — that is the hosted approve
 * INSERT shape. The reverse tip (evaluation time ⇒ non-empty authority) is
 * rejected because it would break that approve INSERT. Orthogonal to tip
 * stacks #1263–#1366, including purchase-recommendation approval dual tips
 * (#1365/#1366) and supplier_orders sent_at / sent_by tips (#1318/#1319).
 * Soft contested merge: none.
 */

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasNonEmptyPurchaseAuthority(
  value: Record<string, unknown> | object | string | null | undefined
): boolean {
  if (value == null) {
    return false;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) {
      return false;
    }
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (isPlainObject(parsed)) {
        return Object.keys(parsed).length > 0;
      }
      return false;
    } catch {
      return true;
    }
  }
  if (isPlainObject(value)) {
    return Object.keys(value).length > 0;
  }
  return false;
}

function hasEvaluatedAt(value: string | Date | null | undefined): boolean {
  return value instanceof Date || (typeof value === "string" && Boolean(value.trim()));
}

/**
 * Domain rejection reason for missing purchase-authority evaluation time when
 * non-empty purchase authority content is already present on a supplier order
 * insert. Returns null when purchase_authority is absent / empty `{}`, or when
 * a non-empty purchase_authority_evaluated_at value is present.
 */
export function validateSupplierOrderPurchaseAuthorityEvaluatedAtEvidence(input: {
  status?: string | null;
  purchaseAuthority?: Record<string, unknown> | object | string | null;
  purchaseAuthorityEvaluatedAt?: string | Date | null;
}): string | null {
  if (!hasNonEmptyPurchaseAuthority(input.purchaseAuthority)) {
    return null;
  }
  if (!hasEvaluatedAt(input.purchaseAuthorityEvaluatedAt)) {
    return "missing_purchase_authority_evaluated_at";
  }
  return null;
}
