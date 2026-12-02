/**
 * Structural audit evidence for mise-action trigger_type identity keys.
 *
 * On current main, `public.mise_actions.trigger_type` is nullable text with no
 * shape CHECK. Leading/trailing whitespace and whitespace-only values are
 * accepted. Hosted writers stamp unpadded correlational trigger classes such as
 * `supplier_order_drafted`, so the happy path stores a trimmed trigger identity
 * (or null when unset). Trusted direct service_role / superuser inserts and
 * updates, fixtures, and future writers can still stamp padding and invent a
 * durable trigger identity that no longer exact-equals sibling
 * `activity_events.trigger_type` / operating-plan correlation used for audit
 * replay and filtering.
 *
 * This tip only fails closed when a non-null trigger_type retains
 * leading/trailing whitespace. Null remains a valid unset trigger identity.
 * Length / ASCII-class / cntrl locale pins stay with their own tips
 * (including open #577). Idempotency-key and trigger_reference padding stay
 * with #1387 / #1410. Decision / failure RPCs are not rewritten.
 */

/**
 * Domain rejection reason for a padded mise-action trigger type.
 * Returns null when the value is null or already trimmed.
 */
export function validateMiseActionTriggerTypeEvidence(input: {
  triggerType: string | null;
}): string | null {
  if (input.triggerType == null) return null;
  if (input.triggerType !== input.triggerType.trim()) {
    return "invalid_identity_key_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit mise-action trigger type is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertMiseActionTriggerType(
  triggerType: string | null
): string | null {
  const evidence = validateMiseActionTriggerTypeEvidence({
    triggerType
  });
  if (evidence) {
    throw new Error("Mise action trigger type must be unpadded");
  }
  return triggerType;
}
