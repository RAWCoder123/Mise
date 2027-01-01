/**
 * Structural audit evidence for action-outcome identity keys.
 *
 * Hosted writers typically stamp unpadded `format(...)` idempotency keys
 * (for example `supplier_delivery_outcome:<uuid>`). On current main, every
 * other insert path (service_role direct inserts, demo/domain helpers that
 * used to omit or invent keys, future writers) can still stamp
 * leading/trailing whitespace onto that NOT NULL identity column.
 *
 * The existing length(trim(...)) CHECK accepts padded non-empty values, so the
 * unique index on `(restaurant_id, idempotency_key)` invents a parallel
 * identity beside the unpadded hosted row. Replay then conflicts with the
 * hosted store.
 *
 * This tip fails closed when the identity key retains leading/trailing
 * whitespace. Blank and whitespace-only values remain owned by the existing
 * length CHECK and domain blank rejection. Length bounds, COLLATE/ASCII-C
 * pins, and mise-action / inventory / restaurant-task / supplier-delivery /
 * finding-decision / activity-event padded identity tips stay with their own
 * PRs.
 */

/**
 * Domain rejection reason for a padded action-outcome idempotency key.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validateActionOutcomeIdempotencyKeyEvidence(input: {
  idempotencyKey: string;
}): string | null {
  if (input.idempotencyKey !== input.idempotencyKey.trim()) {
    return "invalid_idempotency_key_shape";
  }
  return null;
}
