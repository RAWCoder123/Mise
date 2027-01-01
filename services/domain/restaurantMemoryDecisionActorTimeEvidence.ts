/**
 * Structural audit evidence for restaurant-memory correction times when the
 * matching decision actor is already present.
 *
 * Soft status tips (#1299 / #1308) already require corrected_by / corrected_at
 * when status is a manager decision. They do not require corrected_at whenever
 * corrected_by is already stamped. Hosted public.update_restaurant_memory stamps
 * actor and time together via UPDATE, but any INSERT that reaches the table can
 * still mint corrected_by with a null corrected_at — including on active rows
 * where the status tips never demand a decision timestamp. That leaves an
 * attributed correction stamp that Activity / audit analysis cannot place onto
 * a time.
 *
 * This tip fails closed on INSERT when corrected_by is set and corrected_at is
 * null. It does not restore a table-level actor-implies-time CHECK (that would
 * expand beyond this INSERT-only tip boundary), rewrite update_restaurant_memory,
 * or require times when corrected_by is still null. Account-deletion
 * anonymization clears corrected_by via ON DELETE SET NULL / UPDATE and leaves
 * corrected_at intact. Dual of the status⇒actor / status⇒time tips (#1299 /
 * #1308) and companion dual of the time⇒actor tip (#1373 / soft-seq #1917). Soft
 * contested merge: those decision fixtures already stamp matching times. With
 * both pairing tips on the stack, dual leave-alone soft-nulls become
 * tip-coexistence fail expectations. Orthogonal to tip stacks #1263–#1368.
 */

function hasActor(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

function hasTime(value: string | Date | null | undefined): boolean {
  return value instanceof Date || (typeof value === "string" && Boolean(value.trim()));
}

/**
 * Domain rejection reason for missing correction time when the matching actor
 * is already present on a restaurant-memory insert. Returns null when the
 * stamped actor has a matching non-empty timestamp, or when no decision actor
 * is set.
 */
export function validateRestaurantMemoryDecisionActorTimeEvidence(input: {
  correctedBy?: string | null;
  correctedAt?: string | Date | null;
}): string | null {
  if (hasActor(input.correctedBy) && !hasTime(input.correctedAt)) {
    return "missing_corrected_at";
  }
  return null;
}
