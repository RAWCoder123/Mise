/**
 * Structural audit evidence for POS catalog mapping verification-time
 * attribution.
 *
 * `pos_catalog_item_mappings.verified_at` is nullable so draft / rejected /
 * expired inserts legitimately leave it null until a later verification UPDATE
 * stamps the timestamp. Account-deletion anonymization clears only
 * `verified_by` (`ON DELETE SET NULL`) and preserves `verified_at`, so
 * verification history remains time-attributable after the operator identity
 * is removed.
 *
 * Writers INSERT draft mappings and only later UPDATE into
 * `verification_status = 'verified'` with a stamped `verified_at` via the
 * review workflow, so those pre-verification inserts legitimately leave
 * `verified_at` null.
 *
 * On current main, any INSERT that reaches the table can still mint a
 * verified mapping claim (`verification_status = 'verified'`) with
 * `verified_at` null — a verification that Activity / audit analysis cannot
 * place in time. Fixture paths in
 * `authoritative_pos_recipe_identity.test.sql` and
 * `purchase_approval_authority.test.sql` previously minted verified rows
 * without a verification timestamp.
 *
 * This tip fails closed on INSERT when verification_status is already
 * `verified` without a non-null `verified_at`. It does not restore
 * table-level NOT NULL / status-implies-timestamp CHECK (that would couple
 * to every verification UPDATE path and to the companion verified_by actor
 * tip), rewrite any sync writer (they INSERT draft only), or require a
 * timestamp when status is still draft, rejected, or expired. Companion to
 * POS catalog mapping verified_by (#1361); orthogonal to supplier-item
 * verified_at (#1314) and recipe-version verified_at (#1311).
 */

function hasTimestamp(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

/**
 * Domain rejection reason for missing verification-time attribution on insert.
 * Returns null when verification_status is not verified, or when a
 * non-empty verified_at value is present. Matches the SQL tip predicate keyed
 * on verification_status.
 */
export function validatePosCatalogMappingVerifiedAtEvidence(input: {
  verificationStatus?: string | null;
  verifiedAt?: string | null;
}): string | null {
  if (input.verificationStatus !== "verified") {
    return null;
  }
  if (!hasTimestamp(input.verifiedAt)) {
    return "missing_verified_at";
  }
  return null;
}
