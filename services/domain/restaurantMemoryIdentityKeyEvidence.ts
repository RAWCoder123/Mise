/**
 * Structural audit evidence for restaurant-memory identity keys.
 *
 * Hosted writers already mint unpadded `dedupe_key` values (for example
 * `format('supplier-delivery-outcome:%s', lower(trim(supplier_name)))`). On
 * current main, every other insert path (service_role direct inserts, future
 * writers) can still stamp leading/trailing whitespace onto that NOT NULL
 * identity column.
 *
 * The existing length(trim(...)) CHECK accepts padded non-empty values, so the
 * unique index on `(restaurant_id, dedupe_key)` invents a parallel identity
 * beside the trimmed hosted row. Replay then conflicts with the hosted store.
 *
 * Mid-string spaces remain valid: supplier-name legacy keys intentionally keep
 * internal whitespace. This tip only fails closed when the identity key retains
 * leading/trailing whitespace. Blank and whitespace-only values remain owned by
 * the existing length CHECK and domain blank rejection. Length bounds,
 * COLLATE/ASCII-C / cntrl pins, and inventory / restaurant-task /
 * supplier-delivery / finding-decision / activity-event / mise-action /
 * action-outcome / supplier-confirmation padded identity tips stay with their
 * own PRs.
 */

/**
 * Domain rejection reason for a padded restaurant-memory dedupe key.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validateRestaurantMemoryDedupeKeyEvidence(input: {
  dedupeKey: string;
}): string | null {
  if (input.dedupeKey !== input.dedupeKey.trim()) {
    return "invalid_dedupe_key_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit memory identity key is blank or padded.
 * Matches the hosted DB tip exception shape for domain/future writers.
 */
export function assertRestaurantMemoryDedupeKey(dedupeKey: string): string {
  if (!dedupeKey.trim()) {
    throw new Error("Restaurant memories require a dedupe key.");
  }
  const evidence = validateRestaurantMemoryDedupeKeyEvidence({ dedupeKey });
  if (evidence) {
    throw new Error(
      "Restaurant memory dedupe key must be non-blank and unpadded"
    );
  }
  return dedupeKey;
}
