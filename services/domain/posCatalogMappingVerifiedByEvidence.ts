/**
 * Structural audit evidence for POS catalog mapping verifier attribution.
 *
 * `pos_catalog_item_mappings.verified_by` is nullable so account-deletion
 * anonymization can clear only the deleted operator's auth identity while
 * preserving the mapping's operational history (`ON DELETE SET NULL`).
 *
 * Writers INSERT draft mappings and only later UPDATE into
 * `verification_status = 'verified'` with a stamped actor via the review
 * workflow, so those pre-verification inserts legitimately leave
 * `verified_by` null. Rejected / expired rows also leave the actor null when
 * verification never happened.
 *
 * On current main, any INSERT that reaches the table can still mint a
 * verified mapping claim (`verification_status = 'verified'`) with
 * `verified_by` null — an unattributable verification that Activity / audit
 * analysis cannot pin to an operator. Fixture paths in
 * `authoritative_pos_recipe_identity.test.sql` and
 * `purchase_approval_authority.test.sql` previously minted verified rows
 * without a verifier.
 *
 * This tip fails closed on INSERT when verification_status is already
 * `verified` without a non-null `verified_by`. It does not restore
 * table-level NOT NULL / status-implies-actor CHECK (that would block auth
 * anonymization UPDATEs), rewrite any sync writer (they INSERT draft only),
 * or require an actor when status is still draft, rejected, or expired.
 * Orthogonal to recipe-version verified_by (#1310), supplier-item
 * verified_by (#1313), and the companion verified_at tip for this table.
 */

function hasActor(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

/**
 * Domain rejection reason for missing verifier attribution on insert.
 * Returns null when verification_status is not verified, or when a
 * non-empty verifier id is present. Matches the SQL tip predicate keyed on
 * verification_status.
 */
export function validatePosCatalogMappingVerifiedByEvidence(input: {
  verificationStatus?: string | null;
  verifiedBy?: string | null;
}): string | null {
  if (input.verificationStatus !== "verified") {
    return null;
  }
  if (!hasActor(input.verifiedBy)) {
    return "missing_verified_by";
  }
  return null;
}
