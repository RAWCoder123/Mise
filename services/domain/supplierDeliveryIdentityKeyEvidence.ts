/**
 * Structural audit evidence for supplier delivery identity keys.
 *
 * Hosted `public.record_supplier_delivery` already trims `p_client_delivery_id`
 * and derives `idempotency_key` from the trimmed client id before insert. On
 * current main, every other insert path (service_role direct inserts, future
 * writers) can still stamp leading/trailing whitespace onto those NOT NULL
 * identity columns.
 *
 * The existing length(trim(...)) CHECKs accept padded non-empty values, so the
 * unique indexes on `(restaurant_id, client_delivery_id)` and
 * `(restaurant_id, idempotency_key)` invent a parallel identity beside the
 * trimmed RPC row. Replay then conflicts with the hosted trim store.
 *
 * This tip fails closed when either identity key retains leading/trailing
 * whitespace. Blank and whitespace-only values remain owned by the existing
 * length CHECKs and application required-text paths. Length bounds and
 * inventory / restaurant-task padded identity tips stay with their own PRs.
 */

/**
 * Domain rejection reason for a padded client delivery id.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validateClientDeliveryIdEvidence(input: {
  clientDeliveryId: string;
}): string | null {
  if (input.clientDeliveryId !== input.clientDeliveryId.trim()) {
    return "invalid_client_delivery_id_shape";
  }
  return null;
}

/**
 * Domain rejection reason for a padded delivery idempotency key.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validateSupplierDeliveryIdempotencyKeyEvidence(input: {
  idempotencyKey: string;
}): string | null {
  if (input.idempotencyKey !== input.idempotencyKey.trim()) {
    return "invalid_idempotency_key_shape";
  }
  return null;
}
