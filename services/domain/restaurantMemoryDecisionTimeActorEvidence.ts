/**
 * Structural audit evidence for restaurant-memory correction actors when the
 * matching decision timestamp is already present.
 *
 * Soft status tips (#1299 / #1308) already require corrected_by / corrected_at
 * when status is a manager decision. They do not require corrected_by whenever
 * corrected_at is already stamped. Hosted public.update_restaurant_memory stamps
 * actor and time together via UPDATE, but any INSERT that reaches the table can
 * still mint corrected_at with a null corrected_by — including on active rows
 * where the status tips never demand a decision actor. That leaves a correction
 * timestamp that Activity / audit analysis cannot place onto an attributable
 * actor.
 *
 * This tip fails closed on INSERT when corrected_at is set and corrected_by is
 * null. It does not restore a table-level time-implies-actor CHECK (that would
 * expand beyond this INSERT-only tip boundary and would block account-deletion
 * anonymization UPDATEs that clear corrected_by while preserving corrected_at),
 * rewrite update_restaurant_memory, or require actors when corrected_at is still
 * null. Dual of the status⇒actor / status⇒time tips (#1299 / #1308) and
 * companion dual of the actor⇒time tip (#1369 / soft-seq ready-cut). Soft
 * contested merge: those decision fixtures already stamp matching pairs. With
 * both pairing tips on the stack, dual leave-alone soft-nulls become
 * tip-coexistence fail expectations. Orthogonal to tip stacks #1263–#1372.
 */

function hasActor(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

function hasTime(value: string | Date | null | undefined): boolean {
  return value instanceof Date || (typeof value === "string" && Boolean(value.trim()));
}

/**
 * Domain rejection reason for missing correction actor when the matching
 * timestamp is already present on a restaurant-memory insert. Returns null when
 * the stamped time has a matching non-empty actor, or when no decision
 * timestamp is set.
 */
export function validateRestaurantMemoryDecisionTimeActorEvidence(input: {
  correctedBy?: string | null;
  correctedAt?: string | Date | null;
}): string | null {
  if (hasTime(input.correctedAt) && !hasActor(input.correctedBy)) {
    return "missing_corrected_by";
  }
  return null;
}
