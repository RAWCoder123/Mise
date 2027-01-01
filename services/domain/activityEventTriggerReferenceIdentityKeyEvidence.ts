/**
 * Structural audit evidence for activity-event trigger_reference identity keys.
 *
 * On current main, `public.activity_events.trigger_reference` is nullable text
 * with no shape CHECK. Leading/trailing whitespace and whitespace-only values
 * are accepted. Hosted `private.append_activity_event` (via
 * `public.service_append_activity_event`) stamps
 * `nullif(left(trim(p_trigger_reference), 240), '')` so the happy path stores a
 * trimmed correlational trigger identity (or null when unset / blank). Trusted
 * direct service_role / superuser inserts, fixtures, and future writers can
 * still stamp padding and invent a durable trigger identity that no longer
 * exact-equals the provider event / sibling `mise_actions.trigger_reference` /
 * operating-plan correlation used for audit replay.
 *
 * This tip only fails closed when a non-null trigger_reference retains
 * leading/trailing whitespace. Null remains a valid unset trigger identity.
 * Length / ASCII-class / cntrl locale pins stay with their own tips
 * (including open #571 and #1197). Idempotency-key padding stays with #1386.
 * Append RPCs are not rewritten.
 */

/**
 * Domain rejection reason for a padded activity-event trigger reference.
 * Returns null when the value is null or already trimmed.
 */
export function validateActivityEventTriggerReferenceEvidence(input: {
  triggerReference: string | null;
}): string | null {
  if (input.triggerReference == null) return null;
  if (input.triggerReference !== input.triggerReference.trim()) {
    return "invalid_trigger_reference_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit activity-event trigger reference is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertActivityEventTriggerReference(
  triggerReference: string | null
): string | null {
  const evidence = validateActivityEventTriggerReferenceEvidence({
    triggerReference
  });
  if (evidence) {
    throw new Error("Activity event trigger reference must be unpadded");
  }
  return triggerReference;
}
