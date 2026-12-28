/**
 * Structural audit evidence for supplier-order-confirmation identity keys.
 *
 * Hosted `private.service_record_supplier_confirmation` already trims
 * `p_idempotency_key` before insert. On current main, every other insert path
 * (service_role direct inserts, future writers) can still stamp
 * leading/trailing whitespace onto that NOT NULL identity column.
 *
 * The existing length(trim(...)) CHECK accepts padded non-empty values, so the
 * unique index on `(restaurant_id, idempotency_key)` invents a parallel
 * identity beside the trimmed RPC row. Replay then conflicts with the hosted
 * trim store.
 *
 * This tip fails closed when the identity key retains leading/trailing
 * whitespace. Blank and whitespace-only values remain owned by the existing
 * length CHECK and domain blank rejection. Length bounds, COLLATE/ASCII-C
 * pins, and action-outcome / mise-action / inventory / restaurant-task /
 * supplier-delivery / finding-decision / activity-event padded identity tips
 * stay with their own PRs.
 */

/**
 * Domain rejection reason for a padded supplier-confirmation idempotency key.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validateSupplierOrderConfirmationIdempotencyKeyEvidence(input: {
  idempotencyKey: string;
}): string | null {
  if (input.idempotencyKey !== input.idempotencyKey.trim()) {
    return "invalid_idempotency_key_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit confirmation identity key is blank or padded.
 * Matches the hosted DB tip exception shape for domain/future writers.
 */
export function assertSupplierOrderConfirmationIdempotencyKey(
  idempotencyKey: string
): string {
  if (!idempotencyKey.trim()) {
    throw new Error("Supplier confirmations require an idempotency key.");
  }
  const evidence = validateSupplierOrderConfirmationIdempotencyKeyEvidence({
    idempotencyKey
  });
  if (evidence) {
    throw new Error(
      "Supplier confirmation idempotency key must be non-blank and unpadded"
    );
  }
  return idempotencyKey;
}
