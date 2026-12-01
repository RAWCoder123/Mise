/**
 * Structural audit evidence for supplier order provider_message_id identity keys.
 *
 * On current main, `supplier_orders.provider_message_id` is nullable and bounded
 * only by `length(...) between 1 and 512`. That CHECK accepts whitespace-only
 * values and does not require trim-equality. The partial unique index on
 * `(restaurant_id, email_provider, provider_message_id)` where
 * `provider_message_id is not null` therefore accepts a padded twin beside an
 * unpadded row.
 *
 * Hosted Gmail finalize validates length and control characters but does not
 * btrim before UPDATE. The Edge send path passes provider message ids through
 * without trim. Trusted direct service_role inserts/updates, fixtures, and
 * future writers can still stamp leading or trailing spaces and invent a
 * parallel provider-message identity. Idempotent already-sent replay and
 * restaurant-scoped duplicate-send protection that key exact
 * `provider_message_id` can then miss the forged twin or collide on conflict.
 *
 * This tip only fails closed when a non-null provider_message_id retains
 * leading/trailing whitespace. Null remains a valid draft/unsent state. Length
 * and cntrl bounds stay with the existing CHECK; ASCII-C reattachments stay
 * with their own tips / PRs.
 */

/**
 * Domain rejection reason for a padded supplier order provider message id.
 * Returns null when the value is null or already trimmed.
 */
export function validateSupplierOrderProviderMessageIdEvidence(input: {
  providerMessageId: string | null;
}): string | null {
  if (input.providerMessageId == null) return null;
  if (input.providerMessageId !== input.providerMessageId.trim()) {
    return "invalid_provider_message_id_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit supplier order provider message id is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertSupplierOrderProviderMessageId(
  providerMessageId: string | null
): string | null {
  const evidence = validateSupplierOrderProviderMessageIdEvidence({
    providerMessageId
  });
  if (evidence) {
    throw new Error("Supplier order provider message id must be unpadded");
  }
  return providerMessageId;
}
