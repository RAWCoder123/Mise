/**
 * Structural audit evidence for POS catalog mapping verifier actors when the
 * matching verification timestamp is already present.
 *
 * Soft status tips (#1361 / #1362) already require verified_by / verified_at
 * when verification_status is verified. They do not require verified_by
 * whenever verified_at is already stamped. Hosted public.review_pos_catalog_mapping
 * stamps actor and time together via UPDATE, but any INSERT that reaches the
 * table can still mint verified_at with a null verified_by — including on
 * draft / rejected / expired rows where the status tips never demand a
 * verification actor. That leaves a verification timestamp that Activity /
 * audit analysis cannot place onto an attributable actor.
 *
 * This tip fails closed on INSERT when verified_at is set and verified_by is
 * null. It does not restore a table-level time-implies-actor CHECK (that would
 * expand beyond this INSERT-only tip boundary and would block account-deletion
 * anonymization UPDATEs that clear verified_by while preserving verified_at),
 * rewrite review_pos_catalog_mapping or sync writers, or require actors when
 * verified_at is still null. Dual of the status⇒actor / status⇒time tips
 * (#1361 / #1362) and companion dual of the actor⇒time tip (#1374). Soft
 * contested merge: those verified fixtures already stamp matching pairs.
 * Orthogonal to tip stacks #1263–#1374.
 */

function hasActor(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

function hasTime(value: string | Date | null | undefined): boolean {
  return value instanceof Date || (typeof value === "string" && Boolean(value.trim()));
}

/**
 * Domain rejection reason for missing verifier actor when the matching
 * timestamp is already present on a POS catalog mapping insert. Returns null
 * when the stamped time has a matching non-empty actor, or when no verification
 * timestamp is set.
 */
export function validatePosCatalogMappingVerifiedTimeActorEvidence(input: {
  verifiedBy?: string | null;
  verifiedAt?: string | Date | null;
}): string | null {
  if (hasTime(input.verifiedAt) && !hasActor(input.verifiedBy)) {
    return "missing_verified_by";
  }
  return null;
}
