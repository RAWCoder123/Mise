/**
 * Structural audit evidence for supplier email delivery provider_message_id
 * identity keys.
 *
 * On current main, `private.supplier_email_deliveries.provider_message_id` is
 * nullable and bounded only by `length(...) between 1 and 512`. That CHECK
 * accepts whitespace-only values and does not require trim-equality. The
 * partial unique index on `provider_message_id` where
 * `provider_message_id is not null` therefore accepts a padded twin beside an
 * unpadded row.
 *
 * Hosted Gmail finalize (`private.service_complete_supplier_email_send`)
 * validates length and control characters but does not btrim before UPDATE.
 * The Edge send path passes provider message ids through without trim. Trusted
 * direct service_role inserts/updates, fixtures, and future writers can still
 * stamp leading or trailing spaces and invent a parallel provider-message
 * identity. Idempotent already-sent replay and exact
 * `provider_message_id` duplicate protection can then miss the forged twin or
 * collide on conflict.
 *
 * This tip only fails closed when a non-null provider_message_id retains
 * leading/trailing whitespace. Null remains a valid sending/failed/unknown
 * state (sent_check still requires a non-null id only when status = 'sent').
 * Length and cntrl bounds stay with the existing CHECK / ASCII-C pin (#444).
 * Claim / finalize RPCs are not rewritten.
 */

/**
 * Domain rejection reason for a padded supplier email delivery provider
 * message id. Returns null when the value is null or already trimmed.
 */
export function validateSupplierEmailDeliveryProviderMessageIdEvidence(input: {
  providerMessageId: string | null;
}): string | null {
  if (input.providerMessageId == null) return null;
  if (input.providerMessageId !== input.providerMessageId.trim()) {
    return "invalid_provider_message_id_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit supplier email delivery provider message id is
 * padded. Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertSupplierEmailDeliveryProviderMessageId(
  providerMessageId: string | null
): string | null {
  const evidence = validateSupplierEmailDeliveryProviderMessageIdEvidence({
    providerMessageId
  });
  if (evidence) {
    throw new Error(
      "Supplier email delivery provider message id must be unpadded"
    );
  }
  return providerMessageId;
}
