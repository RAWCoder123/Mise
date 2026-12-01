/**
 * Structural audit evidence for activity-event sequence_id identity keys.
 *
 * On current main, `public.activity_events.sequence_id` is nullable text
 * with no shape CHECK. Leading/trailing whitespace and whitespace-only values
 * are accepted. Hosted `private.append_activity_event` (via
 * `public.service_append_activity_event`) stamps
 * `nullif(left(trim(p_sequence_id), 240), '')` so the happy path stores a
 * trimmed operational-story sequence identity (or null when unset / blank).
 * Trusted direct service_role / superuser inserts, fixtures, and future writers
 * can still stamp padding and invent a durable sequence identity that no
 * longer exact-equals sibling activity rows grouped by
 * `(restaurant_id, sequence_id)` for Activity History replay.
 *
 * This tip only fails closed when a non-null sequence_id retains
 * leading/trailing whitespace. Null remains a valid unset sequence identity.
 * Length / ASCII-class / cntrl locale pins stay with their own tips
 * (including open #574). Idempotency-key padding stays with #1386.
 * Trigger-reference padding stays with #1412. Related-entity-id padding stays
 * with #1414. Append RPCs are not rewritten.
 */

/**
 * Domain rejection reason for a padded activity-event sequence id.
 * Returns null when the value is null or already trimmed.
 */
export function validateActivityEventSequenceIdEvidence(input: {
  sequenceId: string | null;
}): string | null {
  if (input.sequenceId == null) return null;
  if (input.sequenceId !== input.sequenceId.trim()) {
    return "invalid_sequence_id_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit activity-event sequence id is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertActivityEventSequenceId(
  sequenceId: string | null
): string | null {
  const evidence = validateActivityEventSequenceIdEvidence({
    sequenceId
  });
  if (evidence) {
    throw new Error("Activity event sequence id must be unpadded");
  }
  return sequenceId;
}
