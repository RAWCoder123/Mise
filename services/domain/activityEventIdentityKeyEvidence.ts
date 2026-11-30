/**
 * Structural audit evidence for activity-event identity keys.
 *
 * Hosted `private.append_activity_event` (via `public.service_append_activity_event`)
 * already trims `p_idempotency_key` before insert. On current main, every other
 * insert path (service_role direct inserts, future writers) can still stamp
 * leading/trailing whitespace onto that NOT NULL identity column.
 *
 * The existing length(trim(...)) CHECK accepts padded non-empty values, so the
 * unique index on `(restaurant_id, idempotency_key)` invents a parallel identity
 * beside the trimmed RPC row. Replay then conflicts with the hosted trim store.
 *
 * This tip fails closed when the identity key retains leading/trailing
 * whitespace. Blank and whitespace-only values remain owned by the existing
 * length CHECK and domain blank fallthrough. Length bounds, COLLATE/ASCII-C
 * pins, and inventory / restaurant-task / supplier-delivery / finding-decision
 * padded identity tips stay with their own PRs.
 */

/**
 * Domain rejection reason for a padded activity-event idempotency key.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validateActivityIdempotencyKeyEvidence(input: {
  idempotencyKey: string;
}): string | null {
  if (input.idempotencyKey !== input.idempotencyKey.trim()) {
    return "invalid_idempotency_key_shape";
  }
  return null;
}
