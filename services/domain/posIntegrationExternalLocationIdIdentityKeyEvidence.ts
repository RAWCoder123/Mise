/**
 * Structural audit evidence for POS integration external_location_id identity
 * keys.
 *
 * On current main, `public.pos_integrations.external_location_id` is nullable
 * text with no shape CHECK. Leading/trailing whitespace and whitespace-only
 * values are accepted. Hosted Square OAuth complete stamps
 * `nullif(trim(coalesce(p_external_location_id, '')), '')` so the happy path
 * stores a trimmed primary location snapshot (or null when disconnected /
 * blank). Trusted direct service_role inserts/updates, fixtures, and future
 * writers can still stamp padding and invent a durable primary POS location
 * identity that no longer exact-equals the provider location id / sibling
 * `pos_locations.external_location_id` used for catalog mapping and sale
 * resolution.
 *
 * This tip only fails closed when a non-null external_location_id retains
 * leading/trailing whitespace. Null remains a valid disconnected / unset
 * primary location snapshot. Length / ASCII-class locale pins stay with open
 * tip #466. OAuth complete and sync RPCs are not rewritten.
 */

/**
 * Domain rejection reason for a padded POS integration external location id.
 * Returns null when the value is null or already trimmed.
 */
export function validatePosIntegrationExternalLocationIdEvidence(input: {
  externalLocationId: string | null;
}): string | null {
  if (input.externalLocationId == null) return null;
  if (input.externalLocationId !== input.externalLocationId.trim()) {
    return "invalid_external_location_id_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit POS integration external location id is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertPosIntegrationExternalLocationId(
  externalLocationId: string | null
): string | null {
  const evidence = validatePosIntegrationExternalLocationIdEvidence({
    externalLocationId
  });
  if (evidence) {
    throw new Error("POS integration external location id must be unpadded");
  }
  return externalLocationId;
}
