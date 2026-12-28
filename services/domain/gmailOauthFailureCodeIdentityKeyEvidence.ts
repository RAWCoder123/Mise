/**
 * Structural audit evidence for Gmail OAuth failure_code identity keys.
 *
 * On current main, `private.gmail_oauth_flows.failure_code` is nullable text
 * bounded only by `length(...) between 1 and 80`. That CHECK accepts
 * leading/trailing whitespace and whitespace-only values. Hosted
 * `private.gmail_safe_error_code` / `service_fail_gmail_oauth` already reject
 * codes that do not match `^[a-z0-9_]{1,80}$`, so the happy failure path
 * cannot stamp padding. Trusted direct service_role / superuser inserts and
 * updates, fixtures, and future writers can still stamp padding and invent a
 * durable OAuth failure label that no longer exact-equals sibling failure
 * labels used for audit replay, filtering, reconnect classification, and
 * operator-facing OAuth failure diagnosis (including exact equality against
 * `'superseded'` when reclaiming open flows).
 *
 * This tip only fails closed when a non-null failure_code retains
 * leading/trailing whitespace. Null remains a valid unset failure label on
 * open and completed flows. Length / ASCII-class / cntrl locale pins stay
 * with their own tips (including open #450 / #650). Require-on-failed stays
 * with tip #1655 / #1804. Require failed_at on failure-coded inserts stays
 * with tip #1658 / #1797. Soft-seq onto tip #1893; soft contested tip
 * leave-alone whitespace-only probes are retargeted so this tip owns the
 * exact unpadded rejection. Begin / fail / complete RPCs are not rewritten.
 */

/**
 * Domain rejection reason for a padded Gmail OAuth failure code. Returns null
 * when the value is null or already trimmed.
 */
export function validateGmailOauthFailureCodeEvidence(input: {
  failureCode: string | null;
}): string | null {
  if (input.failureCode == null) return null;
  if (input.failureCode !== input.failureCode.trim()) {
    return "invalid_error_code_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit Gmail OAuth failure code is padded. Null
 * remains valid. Matches the hosted DB tip exception shape.
 */
export function assertGmailOauthFailureCode(
  failureCode: string | null
): string | null {
  const evidence = validateGmailOauthFailureCodeEvidence({
    failureCode
  });
  if (evidence) {
    throw new Error("Gmail OAuth failure code must be unpadded");
  }
  return failureCode;
}
