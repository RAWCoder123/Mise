/**
 * Structural audit evidence for mise-action error_code identity keys.
 *
 * On current main, `public.mise_actions.error_code` is nullable text with no
 * shape CHECK. Leading/trailing whitespace and whitespace-only values are
 * accepted. Hosted `private.service_record_mise_action_failure` already rejects
 * codes that do not match `^[a-z0-9_]{1,80}$`, so the happy failure path cannot
 * stamp padding. Trusted direct service_role / superuser inserts and updates,
 * fixtures, and future writers can still stamp padding and invent a durable
 * failure label that no longer exact-equals sibling failure labels used for
 * audit replay, filtering, and operator-facing failure classification.
 *
 * This tip only fails closed when a non-null error_code retains
 * leading/trailing whitespace. Null remains a valid unset failure label.
 * Length / ASCII-class / cntrl locale pins stay with their own tips
 * (including open #441 / #449). Failure-evidence-required stays with #1305.
 * Decision / failure RPCs are not rewritten.
 */

/**
 * Domain rejection reason for a padded mise-action error code.
 * Returns null when the value is null or already trimmed.
 */
export function validateMiseActionErrorCodeEvidence(input: {
  errorCode: string | null;
}): string | null {
  if (input.errorCode == null) return null;
  if (input.errorCode !== input.errorCode.trim()) {
    return "invalid_error_code_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit mise-action error code is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertMiseActionErrorCode(
  errorCode: string | null
): string | null {
  const evidence = validateMiseActionErrorCodeEvidence({
    errorCode
  });
  if (evidence) {
    throw new Error("Mise action error code must be unpadded");
  }
  return errorCode;
}
