/**
 * Structural audit evidence for operational finding-decision identity keys.
 *
 * Hosted `public.record_operational_finding_decision` already trims
 * `p_client_event_id` and `p_idempotency_key` before insert. On current main,
 * every other insert path (service_role direct inserts, future writers) can
 * still stamp leading/trailing whitespace onto those NOT NULL identity columns.
 *
 * The existing length(trim(...)) CHECKs accept padded non-empty values, so the
 * unique indexes on `(restaurant_id, client_event_id)` and
 * `(restaurant_id, idempotency_key)` invent a parallel identity beside the
 * trimmed RPC row. Outbox replay then conflicts with the hosted trim store.
 *
 * This tip fails closed when either identity key retains leading/trailing
 * whitespace. Blank and whitespace-only values remain owned by the existing
 * length CHECKs and domain `requireBoundedText`. Length bounds, COLLATE/ASCII-C
 * pins, and inventory / restaurant-task / supplier-delivery padded identity
 * tips stay with their own PRs.
 */

/**
 * Domain rejection reason for a padded finding-decision client event id.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validateFindingDecisionClientEventIdEvidence(input: {
  clientEventId: string;
}): string | null {
  if (input.clientEventId !== input.clientEventId.trim()) {
    return "invalid_client_event_id_shape";
  }
  return null;
}

/**
 * Domain rejection reason for a padded finding-decision idempotency key.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validateFindingDecisionIdempotencyKeyEvidence(input: {
  idempotencyKey: string;
}): string | null {
  if (input.idempotencyKey !== input.idempotencyKey.trim()) {
    return "invalid_idempotency_key_shape";
  }
  return null;
}
