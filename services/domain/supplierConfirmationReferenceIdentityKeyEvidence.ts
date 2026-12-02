/**
 * Structural audit evidence for supplier-order-confirmation reference keys.
 *
 * On current main, `public.supplier_order_confirmations.confirmation_reference`
 * is nullable text with no shape CHECK. Leading/trailing whitespace and
 * whitespace-only values are accepted. Hosted
 * `private.service_record_supplier_confirmation` already stores
 * `nullif(left(trim(p_confirmation_reference), 512), '')`, so the happy path
 * stores a trimmed vendor confirmation reference (or null). Trusted direct
 * service_role / superuser inserts, fixtures, and future writers can still
 * stamp padding and invent a durable confirmation reference that no longer
 * exact-equals sibling confirmation / activity correlation used for audit
 * replay and filtering.
 *
 * This tip only fails closed when a non-null confirmation_reference retains
 * leading/trailing whitespace. Null remains a valid unset confirmation
 * reference. Length / ASCII-class / cntrl locale pins stay with their own tips
 * (including open #604). Idempotency-key padding stays with #1389. The record
 * RPC is not rewritten.
 */

/**
 * Domain rejection reason for a padded supplier confirmation reference.
 * Returns null when the value is null or already trimmed.
 */
export function validateSupplierConfirmationReferenceEvidence(input: {
  confirmationReference: string | null;
}): string | null {
  if (input.confirmationReference == null) return null;
  if (input.confirmationReference !== input.confirmationReference.trim()) {
    return "invalid_identity_key_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit supplier confirmation reference is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertSupplierConfirmationReference(
  confirmationReference: string | null
): string | null {
  const evidence = validateSupplierConfirmationReferenceEvidence({
    confirmationReference
  });
  if (evidence) {
    throw new Error("Supplier confirmation reference must be unpadded");
  }
  return confirmationReference;
}
