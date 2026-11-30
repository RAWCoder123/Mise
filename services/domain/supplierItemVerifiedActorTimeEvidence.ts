/**
 * Structural audit evidence for supplier-item verification times when the
 * matching verifier actor is already present.
 *
 * Soft status tips (#1313 / #1314) already require verified_by / verified_at
 * when verification_status is verified. They do not require verified_at
 * whenever verified_by is already stamped. Writers may INSERT draft supplier
 * items and later UPDATE into verified with actor and time together, but any
 * INSERT that reaches the table can still mint verified_by with a null
 * verified_at — including on draft / rejected / expired rows where the status
 * tips never demand a verification timestamp. That leaves an attributed
 * verification stamp that Activity / audit analysis cannot place onto a time.
 *
 * This tip fails closed on INSERT when verified_by is set and verified_at is
 * null. It does not restore a table-level actor-implies-time CHECK (that would
 * expand beyond this INSERT-only tip boundary), rewrite any verify writer, or
 * require times when verified_by is still null. Account-deletion anonymization
 * clears verified_by via ON DELETE SET NULL and leaves verified_at intact.
 * Dual of the status⇒actor / status⇒time tips (#1313 / #1314); mirrors POS
 * catalog actor⇒time tip (#1374). Soft contested merge: those verified
 * fixtures already stamp matching times. Orthogonal to tip stacks
 * #1263–#1377.
 */

function hasActor(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

function hasTime(value: string | Date | null | undefined): boolean {
  return value instanceof Date || (typeof value === "string" && Boolean(value.trim()));
}

/**
 * Domain rejection reason for missing verification time when the matching
 * actor is already present on a supplier-item insert. Returns null when the
 * stamped actor has a matching non-empty timestamp, or when no verifier actor
 * is set.
 */
export function validateSupplierItemVerifiedActorTimeEvidence(input: {
  verifiedBy?: string | null;
  verifiedAt?: string | Date | null;
}): string | null {
  if (hasActor(input.verifiedBy) && !hasTime(input.verifiedAt)) {
    return "missing_verified_at";
  }
  return null;
}
