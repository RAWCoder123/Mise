/**
 * Structural audit evidence for supplier email delivery last_error_code
 * identity keys.
 *
 * On current main, `private.supplier_email_deliveries.last_error_code` is
 * nullable text bounded only by `length(...) between 1 and 80`. That CHECK
 * accepts leading/trailing whitespace and whitespace-only values. Hosted
 * `private.gmail_safe_error_code` / `service_fail_supplier_email_send`
 * already reject codes that do not match `^[a-z0-9_]{1,80}$`, so the happy
 * failure path cannot stamp padding. Trusted direct service_role / superuser
 * inserts and updates, fixtures, and future writers can still stamp padding
 * and invent a durable failure label that no longer exact-equals sibling
 * failure labels used for audit replay, filtering, and operator-facing
 * failure classification (including coalesce into mise_actions.error_code).
 *
 * This tip only fails closed when a non-null last_error_code retains
 * leading/trailing whitespace. Null remains a valid unset failure label on
 * sending/sent rows. Length / ASCII-class / cntrl locale pins stay with their
 * own tips (including open #649). Require-on-failed/unknown stays with #1323.
 * Provider-message and rfc-message padded identity tips stay with #1400 /
 * #1401. Fail / claim / complete RPCs are not rewritten.
 */

/**
 * Domain rejection reason for a padded supplier email delivery last error
 * code. Returns null when the value is null or already trimmed.
 */
export function validateSupplierEmailDeliveryLastErrorCodeEvidence(input: {
  lastErrorCode: string | null;
}): string | null {
  if (input.lastErrorCode == null) return null;
  if (input.lastErrorCode !== input.lastErrorCode.trim()) {
    return "invalid_error_code_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit supplier email delivery last error code is
 * padded. Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertSupplierEmailDeliveryLastErrorCode(
  lastErrorCode: string | null
): string | null {
  const evidence = validateSupplierEmailDeliveryLastErrorCodeEvidence({
    lastErrorCode
  });
  if (evidence) {
    throw new Error(
      "Supplier email delivery last error code must be unpadded"
    );
  }
  return lastErrorCode;
}
