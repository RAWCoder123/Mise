/**
 * Structural audit evidence for supplier email delivery rfc_message_id
 * identity keys.
 *
 * On current main, `private.supplier_email_deliveries.rfc_message_id` is
 * NOT NULL and bounded only by `length(...) between 6 and 512` plus a cntrl
 * CHECK. That CHECK accepts leading/trailing whitespace and whitespace-only
 * values of length 6–512. Hosted claim
 * (`private.service_claim_supplier_email_send`) validates length and control
 * characters but does not btrim before INSERT/UPDATE. Reclaim compares
 * exact inequality (`delivery.rfc_message_id <> p_rfc_message_id`), so a
 * padded stored Message-Id and a trimmed reclaim Message-Id diverge. Trusted
 * direct service_role inserts/updates, fixtures, and future writers can still
 * stamp padding and invent a parallel RFC Message-Id identity beside a clean
 * claim.
 *
 * This tip only fails closed when rfc_message_id retains leading/trailing
 * whitespace. Length and cntrl bounds stay with the existing CHECK / ASCII-C
 * pins (#418 / #427). Claim / finalize RPCs and Edge send are not rewritten.
 */

/**
 * Domain rejection reason for a padded supplier email delivery RFC message id.
 * Returns null when the value is already trimmed.
 */
export function validateSupplierEmailDeliveryRfcMessageIdEvidence(input: {
  rfcMessageId: string;
}): string | null {
  if (input.rfcMessageId !== input.rfcMessageId.trim()) {
    return "invalid_rfc_message_id_shape";
  }
  return null;
}

/**
 * Fail closed when an RFC message id is padded. Matches the hosted DB tip
 * exception shape.
 */
export function assertSupplierEmailDeliveryRfcMessageId(
  rfcMessageId: string
): string {
  const evidence = validateSupplierEmailDeliveryRfcMessageIdEvidence({
    rfcMessageId
  });
  if (evidence) {
    throw new Error("Supplier email delivery RFC message id must be unpadded");
  }
  return rfcMessageId;
}
