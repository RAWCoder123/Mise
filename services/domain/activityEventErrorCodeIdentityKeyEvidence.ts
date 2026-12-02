/**
 * Structural audit evidence for activity-event error_code identity keys.
 *
 * On current main, `public.activity_events.error_code` is nullable text
 * with no shape CHECK. Leading/trailing whitespace and whitespace-only values
 * are accepted. Hosted `private.append_activity_event` (via
 * `public.service_append_activity_event`) stamps
 * `nullif(left(trim(p_error_code), 80), '')` so the happy path stores a
 * trimmed failure label (or null when unset / blank).
 * Trusted direct service_role / superuser inserts, fixtures, and future writers
 * can still stamp padding and invent a durable failure label that no longer
 * exact-equals sibling failure labels used for audit replay, filtering, and
 * operator-facing failure classification.
 *
 * This tip only fails closed when a non-null error_code retains
 * leading/trailing whitespace. Null remains a valid unset failure label.
 * Length / ASCII-class / cntrl locale pins stay with their own tips
 * (including open #575). Idempotency-key padding stays with #1386.
 * Trigger-reference padding stays with #1412. Related-entity-id padding stays
 * with #1414. Sequence-id padding stays with #1415. Related-entity-type
 * padding stays with #1416. Append RPCs are not rewritten.
 */

/**
 * Domain rejection reason for a padded activity-event error code.
 * Returns null when the value is null or already trimmed.
 */
export function validateActivityEventErrorCodeEvidence(input: {
  errorCode: string | null;
}): string | null {
  if (input.errorCode == null) return null;
  if (input.errorCode !== input.errorCode.trim()) {
    return "invalid_error_code_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit activity-event error code is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertActivityEventErrorCode(
  errorCode: string | null
): string | null {
  const evidence = validateActivityEventErrorCodeEvidence({
    errorCode
  });
  if (evidence) {
    throw new Error("Activity event error code must be unpadded");
  }
  return errorCode;
}
