/**
 * Structural audit evidence for POS sale provider identity keys.
 *
 * On current main, `pos_sales.provider_location_id`,
 * `provider_catalog_item_id`, and `provider_variation_id` are nullable and
 * bounded only by length-without-trim plus control-character CHECKs. Hosted
 * Square sync inserts `nullif(left(trim(...), 128), '')`, so the hosted path
 * stores clean keys in practice. Trusted direct service_role inserts,
 * fixtures, and future writers can still stamp leading/trailing spaces onto
 * those identity columns.
 *
 * There is no trim-equality CHECK today, so padded non-empty values invent a
 * parallel provider identity beside the unpadded hosted row. Recipe depletion
 * and planning that resolve sales through exact provider catalog/variation
 * identity can then miss the forged twin or collide when replaying the same
 * sale line under a different source_record_id. Null remains a valid
 * unknown-provider-identity state; whitespace-only values are padded shapes
 * that must fail closed rather than becoming non-null opaque twins of null.
 *
 * This tip only fails closed when a non-null provider identity key retains
 * leading/trailing whitespace. Length bounds, control-character pins, and
 * ASCII-C reattachments stay with their own tips / PRs.
 */

/**
 * Domain rejection reason for a padded POS sale provider location id.
 * Returns null when the value is null or already trimmed.
 */
export function validatePosSaleProviderLocationIdEvidence(input: {
  providerLocationId: string | null;
}): string | null {
  if (input.providerLocationId == null) return null;
  if (input.providerLocationId !== input.providerLocationId.trim()) {
    return "invalid_provider_location_id_shape";
  }
  return null;
}

/**
 * Domain rejection reason for a padded POS sale provider catalog item id.
 * Returns null when the value is null or already trimmed.
 */
export function validatePosSaleProviderCatalogItemIdEvidence(input: {
  providerCatalogItemId: string | null;
}): string | null {
  if (input.providerCatalogItemId == null) return null;
  if (input.providerCatalogItemId !== input.providerCatalogItemId.trim()) {
    return "invalid_provider_catalog_item_id_shape";
  }
  return null;
}

/**
 * Domain rejection reason for a padded POS sale provider variation id.
 * Returns null when the value is null or already trimmed.
 */
export function validatePosSaleProviderVariationIdEvidence(input: {
  providerVariationId: string | null;
}): string | null {
  if (input.providerVariationId == null) return null;
  if (input.providerVariationId !== input.providerVariationId.trim()) {
    return "invalid_provider_variation_id_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit POS sale provider location id is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertPosSaleProviderLocationId(
  providerLocationId: string | null
): string | null {
  const evidence = validatePosSaleProviderLocationIdEvidence({
    providerLocationId
  });
  if (evidence) {
    throw new Error(
      "POS sale provider location id must be unpadded"
    );
  }
  return providerLocationId;
}

/**
 * Fail closed when an explicit POS sale provider catalog item id is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertPosSaleProviderCatalogItemId(
  providerCatalogItemId: string | null
): string | null {
  const evidence = validatePosSaleProviderCatalogItemIdEvidence({
    providerCatalogItemId
  });
  if (evidence) {
    throw new Error(
      "POS sale provider catalog item id must be unpadded"
    );
  }
  return providerCatalogItemId;
}

/**
 * Fail closed when an explicit POS sale provider variation id is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertPosSaleProviderVariationId(
  providerVariationId: string | null
): string | null {
  const evidence = validatePosSaleProviderVariationIdEvidence({
    providerVariationId
  });
  if (evidence) {
    throw new Error(
      "POS sale provider variation id must be unpadded"
    );
  }
  return providerVariationId;
}
