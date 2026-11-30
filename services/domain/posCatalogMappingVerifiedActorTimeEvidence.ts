/**
 * Structural audit evidence for POS catalog mapping verification times when
 * the matching verifier actor is already present.
 *
 * Soft status tips (#1361 / #1362) already require verified_by / verified_at
 * when verification_status is verified. They do not require verified_at
 * whenever verified_by is already stamped. Hosted public.review_pos_catalog_mapping
 * stamps actor and time together via UPDATE, but any INSERT that reaches the
 * table can still mint verified_by with a null verified_at — including on
 * draft / rejected / expired rows where the status tips never demand a
 * verification timestamp. That leaves an attributed verification stamp that
 * Activity / audit analysis cannot place onto a time.
 *
 * This tip fails closed on INSERT when verified_by is set and verified_at is
 * null. It does not restore a table-level actor-implies-time CHECK (that would
 * expand beyond this INSERT-only tip boundary), rewrite review_pos_catalog_mapping
 * or sync writers, or require times when verified_by is still null.
 * Account-deletion anonymization clears verified_by via ON DELETE SET NULL and
 * leaves verified_at intact. Dual of the status⇒actor / status⇒time tips
 * (#1361 / #1362). Soft contested merge: those verified fixtures already stamp
 * matching times. Orthogonal to tip stacks #1263–#1373.
 */

function hasActor(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

function hasTime(value: string | Date | null | undefined): boolean {
  return value instanceof Date || (typeof value === "string" && Boolean(value.trim()));
}

/**
 * Domain rejection reason for missing verification time when the matching
 * actor is already present on a POS catalog mapping insert. Returns null when
 * the stamped actor has a matching non-empty timestamp, or when no verifier
 * actor is set.
 */
export function validatePosCatalogMappingVerifiedActorTimeEvidence(input: {
  verifiedBy?: string | null;
  verifiedAt?: string | Date | null;
}): string | null {
  if (hasActor(input.verifiedBy) && !hasTime(input.verifiedAt)) {
    return "missing_verified_at";
  }
  return null;
}
