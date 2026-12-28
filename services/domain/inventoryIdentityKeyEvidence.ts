/**
 * Structural audit evidence for inventory ledger identity keys.
 *
 * Hosted `public.record_inventory_event` already trims `p_client_event_id` and
 * `p_idempotency_key` before insert. On current main, every other insert path
 * (direct service inserts, count-session approval, demo/outbox accept) can still
 * stamp leading/trailing whitespace onto those NOT NULL identity columns.
 *
 * The existing length(trim(...)) CHECKs accept padded non-empty values, so the
 * unique indexes on `(restaurant_id, client_event_id)` and
 * `(restaurant_id, idempotency_key)` invent a parallel identity beside the
 * trimmed RPC row. Outbox replay then conflicts with the hosted trim store
 * (`sameEventPayload` treats `"  id  "` and `"id"` as different).
 *
 * This tip fails closed when either identity key retains leading/trailing
 * whitespace. Blank and whitespace-only values remain owned by the existing
 * length CHECKs and domain `missing_idempotency`. Length bounds, control-
 * character pins, source_reference shape, and ASCII-C operator-path tips stay
 * with their own PRs.
 */

/**
 * Domain rejection reason for a padded client event id.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validateClientEventIdEvidence(input: {
  clientEventId: string;
}): string | null {
  if (input.clientEventId !== input.clientEventId.trim()) {
    return "invalid_client_event_id_shape";
  }
  return null;
}

/**
 * Domain rejection reason for a padded idempotency key.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validateIdempotencyKeyEvidence(input: {
  idempotencyKey: string;
}): string | null {
  if (input.idempotencyKey !== input.idempotencyKey.trim()) {
    return "invalid_idempotency_key_shape";
  }
  return null;
}
