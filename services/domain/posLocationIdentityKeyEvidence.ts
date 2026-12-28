/**
 * Structural audit evidence for POS location identity keys.
 *
 * Hosted Square sync inserts `left(external_location_id, 128)` without an
 * explicit trim. Provider location IDs are expected to arrive already unpadded,
 * so the hosted path stores clean keys in practice. On current main, every
 * other insert path (trusted direct service_role inserts, future writers) can
 * still stamp leading/trailing whitespace onto that NOT NULL identity column.
 *
 * There is no trim-equality CHECK today, so padded non-empty values invent a
 * parallel unique identity beside the unpadded hosted row under
 * `(restaurant_id, pos_integration_id, external_location_id)`. Catalog mapping
 * joins and sale resolution that assume one provider location identity can then
 * miss the forged twin or collide on replay.
 *
 * This tip only fails closed when the identity key retains leading/trailing
 * whitespace. Blank and whitespace-only values remain owned by NOT NULL /
 * application writers. Soft-null POS catalog verifier tips and other
 * padded-identity tips stay with their own PRs.
 */

/**
 * Domain rejection reason for a padded POS location external id.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validatePosLocationExternalLocationIdEvidence(input: {
  externalLocationId: string;
}): string | null {
  if (input.externalLocationId !== input.externalLocationId.trim()) {
    return "invalid_external_location_id_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit POS location identity key is blank or padded.
 * Matches the hosted DB tip exception shape for domain/future writers.
 */
export function assertPosLocationExternalLocationId(
  externalLocationId: string
): string {
  if (!externalLocationId.trim()) {
    throw new Error("POS locations require an external location id.");
  }
  const evidence = validatePosLocationExternalLocationIdEvidence({
    externalLocationId
  });
  if (evidence) {
    throw new Error(
      "POS location external location id must be non-blank and unpadded"
    );
  }
  return externalLocationId;
}
