/**
 * Structural audit evidence for activity-event trigger_type identity keys.
 *
 * On current main, `public.activity_events.trigger_type` is NOT NULL text
 * bounded only by `length(trim(...)) between 1 and 120`. That CHECK accepts
 * leading/trailing whitespace around an otherwise valid trigger type. Hosted
 * `private.append_activity_event` (via `public.service_append_activity_event`)
 * stamps `left(trim(p_trigger_type), 120)` so the happy path stores a trimmed
 * correlational trigger class. Trusted direct service_role / superuser
 * inserts, fixtures, and future writers can still stamp padding and invent a
 * durable trigger identity that no longer exact-equals sibling
 * `mise_actions.trigger_type` / operating-plan correlation used for audit
 * replay and filtering.
 *
 * This tip only fails closed when trigger_type retains leading/trailing
 * whitespace. Blank / short-after-trim values remain owned by the existing
 * length CHECK. Length / ASCII-class / cntrl locale pins stay with their own
 * tips (including open #568 and #1201). Idempotency-key and trigger_reference
 * padding stay with #1386 / #1412. Append RPCs are not rewritten.
 */

/**
 * Domain rejection reason for a padded activity-event trigger type. Returns
 * null when the value is already trimmed.
 */
export function validateActivityEventTriggerTypeEvidence(input: {
  triggerType: string;
}): string | null {
  if (input.triggerType !== input.triggerType.trim()) {
    return "invalid_identity_key_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit activity-event trigger type is padded.
 * Matches the hosted DB tip exception shape.
 */
export function assertActivityEventTriggerType(triggerType: string): string {
  const evidence = validateActivityEventTriggerTypeEvidence({ triggerType });
  if (evidence) {
    throw new Error("Activity event trigger type must be unpadded");
  }
  return triggerType;
}
