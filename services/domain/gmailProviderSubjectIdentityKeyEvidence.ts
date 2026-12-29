/**
 * Structural audit evidence for Gmail credential provider_subject identity keys.
 *
 * On current main, `private.gmail_credentials.provider_subject` is NOT NULL and
 * bounded only by `length(...) between 1 and 255`. That CHECK accepts
 * leading/trailing whitespace and whitespace-only values of length 1–255.
 * `restaurant_id` is unique (one credential per restaurant), so this is a
 * weaker invent than a globally unique twin, but padded values still corrupt
 * the durable Google account identity bound 1:1 to a restaurant Gmail
 * credential for supplier-email send, reconnect continuity, and exact-equality
 * audit of the OAuth subject. Hosted OAuth complete
 * (`private.service_complete_gmail_oauth`) validates length but does not
 * btrim before INSERT/UPDATE. Edge `gmail-oauth-callback` reads Google
 * `sub` through `stringField` without trimming. Trusted direct service_role
 * inserts/updates, fixtures, and future writers can still stamp padding.
 *
 * This tip only fails closed when provider_subject retains leading/trailing
 * whitespace. Length / ASCII-class bounds stay with the open locale pin
 * (#464). OAuth complete and Edge writers are not rewritten.
 */

/**
 * Domain rejection reason for a padded Gmail provider subject.
 * Returns null when the value is already trimmed.
 */
export function validateGmailProviderSubjectEvidence(input: {
  providerSubject: string;
}): string | null {
  if (input.providerSubject !== input.providerSubject.trim()) {
    return "invalid_provider_subject_shape";
  }
  return null;
}

/**
 * Fail closed when a Gmail provider subject is padded. Matches the hosted DB
 * tip exception shape.
 */
export function assertGmailProviderSubject(providerSubject: string): string {
  const evidence = validateGmailProviderSubjectEvidence({ providerSubject });
  if (evidence) {
    throw new Error("Gmail credential provider subject must be unpadded");
  }
  return providerSubject;
}
