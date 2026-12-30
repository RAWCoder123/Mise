/**
 * Structural audit evidence for purchase-decision identity keys.
 *
 * Hosted writers already mint unpadded `source_event_key` values (for example
 * `audit_log:${sourceAuditLogId}`). On current main, every other insert path
 * (trusted direct inserts, future writers, compensation callers that pass an
 * explicit key) can still stamp leading/trailing whitespace onto that NOT NULL
 * identity column.
 *
 * The existing length(...) CHECK does not trim, so padded non-empty values
 * invent a parallel unique identity beside the unpadded hosted row under
 * `(restaurant_id, source_event_key)`. Replay then conflicts with the hosted
 * store.
 *
 * This tip only fails closed when the identity key retains leading/trailing
 * whitespace. Blank and whitespace-only values remain owned by the existing
 * length CHECK and domain blank rejection. Length bounds, COLLATE/ASCII-C
 * pin (#451), soft-null actor tips (#1293), and other padded-identity tips
 * stay with their own PRs.
 */

/**
 * Domain rejection reason for a padded purchase-decision source event key.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validatePurchaseDecisionSourceEventKeyEvidence(input: {
  sourceEventKey: string;
}): string | null {
  if (input.sourceEventKey !== input.sourceEventKey.trim()) {
    return "invalid_source_event_key_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit purchase-decision identity key is blank or
 * padded. Matches the hosted DB tip exception shape for domain/future writers.
 */
export function assertPurchaseDecisionSourceEventKey(
  sourceEventKey: string
): string {
  if (!sourceEventKey.trim()) {
    throw new Error("Purchase decision events require a source event key.");
  }
  const evidence = validatePurchaseDecisionSourceEventKeyEvidence({
    sourceEventKey
  });
  if (evidence) {
    throw new Error(
      "Purchase decision source event key must be non-blank and unpadded"
    );
  }
  return sourceEventKey;
}
