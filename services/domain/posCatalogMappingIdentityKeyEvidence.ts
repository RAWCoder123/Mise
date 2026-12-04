/**
 * Structural audit evidence for POS catalog mapping identity keys.
 *
 * Hosted Square catalog sync inserts
 * `left(external_catalog_item_id, 128)` / `left(external_variation_id, 128)`
 * without an explicit trim. Provider catalog IDs are expected to arrive already
 * unpadded, so the hosted path stores clean keys in practice. On current main,
 * every other insert path (trusted direct service_role inserts, fixtures,
 * future writers) can still stamp leading/trailing whitespace onto those
 * NOT NULL identity columns.
 *
 * There is no trim-equality CHECK today, so padded non-empty values invent a
 * parallel unique identity beside the unpadded hosted row under
 * `(restaurant_id, pos_location_id, external_catalog_item_id,
 * external_variation_id, effective_from)`. Sale/recipe resolution and mapping
 * review that assume one provider catalog identity can then miss the forged
 * twin or collide on replay. Empty `external_variation_id` remains a valid
 * no-variation identity; whitespace-only variation invents a twin of `''`.
 *
 * This tip only fails closed when either identity key retains leading/trailing
 * whitespace. Blank catalog item ids remain owned by NOT NULL / application
 * writers. Soft-null POS catalog verifier tips and other padded-identity tips
 * stay with their own PRs.
 */

/**
 * Domain rejection reason for a padded POS catalog item external id.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validatePosCatalogExternalCatalogItemIdEvidence(input: {
  externalCatalogItemId: string;
}): string | null {
  if (input.externalCatalogItemId !== input.externalCatalogItemId.trim()) {
    return "invalid_external_catalog_item_id_shape";
  }
  return null;
}

/**
 * Domain rejection reason for a padded POS catalog variation external id.
 * Returns null when the value is already trimmed. Empty string is a valid
 * no-variation identity; blankness after trim is not required here.
 */
export function validatePosCatalogExternalVariationIdEvidence(input: {
  externalVariationId: string;
}): string | null {
  if (input.externalVariationId !== input.externalVariationId.trim()) {
    return "invalid_external_variation_id_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit POS catalog item identity key is blank or padded.
 * Matches the hosted DB tip exception shape for domain/future writers.
 */
export function assertPosCatalogExternalCatalogItemId(
  externalCatalogItemId: string
): string {
  if (!externalCatalogItemId.trim()) {
    throw new Error("POS catalog mappings require an external catalog item id.");
  }
  const evidence = validatePosCatalogExternalCatalogItemIdEvidence({
    externalCatalogItemId
  });
  if (evidence) {
    throw new Error(
      "POS catalog mapping external catalog item id must be non-blank and unpadded"
    );
  }
  return externalCatalogItemId;
}

/**
 * Fail closed when a POS catalog variation identity key is padded.
 * Empty string remains a valid no-variation identity.
 * Matches the hosted DB tip exception shape for domain/future writers.
 */
export function assertPosCatalogExternalVariationId(
  externalVariationId: string
): string {
  const evidence = validatePosCatalogExternalVariationIdEvidence({
    externalVariationId
  });
  if (evidence) {
    throw new Error(
      "POS catalog mapping external variation id must be unpadded"
    );
  }
  return externalVariationId;
}
