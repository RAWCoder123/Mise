/**
 * Structural audit evidence for mise-action trigger_reference identity keys.
 *
 * On current main, `public.mise_actions.trigger_reference` is nullable text
 * with no shape CHECK. Leading/trailing whitespace and whitespace-only values
 * are accepted. Hosted writers stamp
 * `nullif(left(trim(p_trigger_reference), 240), '')` so the happy path stores a
 * trimmed correlational trigger identity (or null when unset / blank). Trusted
 * direct service_role / superuser inserts and updates, fixtures, and future
 * writers can still stamp padding and invent a durable trigger identity that no
 * longer exact-equals the provider event / sibling activity
 * `trigger_reference` used for correlation and audit replay.
 *
 * This tip only fails closed when a non-null trigger_reference retains
 * leading/trailing whitespace. Null remains a valid unset trigger identity.
 * Length / ASCII-class / cntrl locale pins stay with their own tips
 * (including open #576). Idempotency-key padding stays with #1387. Decision /
 * failure RPCs are not rewritten.
 */

/**
 * Domain rejection reason for a padded mise-action trigger reference.
 * Returns null when the value is null or already trimmed.
 */
export function validateMiseActionTriggerReferenceEvidence(input: {
  triggerReference: string | null;
}): string | null {
  if (input.triggerReference == null) return null;
  if (input.triggerReference !== input.triggerReference.trim()) {
    return "invalid_trigger_reference_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit mise-action trigger reference is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertMiseActionTriggerReference(
  triggerReference: string | null
): string | null {
  const evidence = validateMiseActionTriggerReferenceEvidence({
    triggerReference
  });
  if (evidence) {
    throw new Error("Mise action trigger reference must be unpadded");
  }
  return triggerReference;
}
