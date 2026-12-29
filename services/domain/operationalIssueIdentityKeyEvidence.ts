/**
 * Structural audit evidence for operational-issue identity keys.
 *
 * Hosted writers already mint unpadded `dedupe_key` values (for example
 * `format('inventory-risk:%s', inventory_item_id)`). On current main, every
 * other insert path (service_role direct inserts, future writers) can still
 * stamp leading/trailing whitespace onto that NOT NULL identity column.
 *
 * The existing length(trim(...)) CHECK accepts padded non-empty values, so the
 * unique index on `(restaurant_id, dedupe_key)` invents a parallel identity
 * beside the trimmed hosted row. Replay then conflicts with the hosted store.
 *
 * This tip only fails closed when the identity key retains leading/trailing
 * whitespace. Blank and whitespace-only values remain owned by the existing
 * length CHECK and domain blank rejection. Length bounds, COLLATE/ASCII-C
 * pins (#456), and inventory / restaurant-task / supplier-delivery /
 * finding-decision / activity-event / mise-action / action-outcome /
 * supplier-confirmation / restaurant-memory padded identity tips stay with
 * their own PRs.
 */

/**
 * Domain rejection reason for a padded operational-issue dedupe key.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validateOperationalIssueDedupeKeyEvidence(input: {
  dedupeKey: string;
}): string | null {
  if (input.dedupeKey !== input.dedupeKey.trim()) {
    return "invalid_dedupe_key_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit operational-issue identity key is blank or
 * padded. Matches the hosted DB tip exception shape for domain/future writers.
 */
export function assertOperationalIssueDedupeKey(dedupeKey: string): string {
  if (!dedupeKey.trim()) {
    throw new Error("Operational issues require a dedupe key.");
  }
  const evidence = validateOperationalIssueDedupeKeyEvidence({ dedupeKey });
  if (evidence) {
    throw new Error(
      "Operational issue dedupe key must be non-blank and unpadded"
    );
  }
  return dedupeKey;
}
