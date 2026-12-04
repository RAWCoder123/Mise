/**
 * Structural audit evidence for activity-event related_entity_id identity keys.
 *
 * On current main, `public.activity_events.related_entity_id` is nullable text
 * with no shape CHECK. Leading/trailing whitespace and whitespace-only values
 * are accepted. Hosted `private.append_activity_event` (via
 * `public.service_append_activity_event`) stamps
 * `nullif(left(trim(p_related_entity_id), 240), '')` so the happy path stores a
 * trimmed correlational related-entity identity (or null when unset / blank).
 * Trusted direct service_role / superuser inserts, fixtures, and future writers
 * can still stamp padding and invent a durable related-entity identity that no
 * longer exact-equals the sibling `operational_issues.related_entity_id` /
 * restaurant_tasks / `mise_actions` correlation used for audit replay.
 *
 * This tip only fails closed when a non-null related_entity_id retains
 * leading/trailing whitespace. Null remains a valid unset related-entity
 * identity. Length / ASCII-class / cntrl locale pins stay with their own tips
 * (including open #573 and #1198). Idempotency-key padding stays with #1386.
 * Trigger-reference padding stays with #1412. Append RPCs are not rewritten.
 */

/**
 * Domain rejection reason for a padded activity-event related entity id.
 * Returns null when the value is null or already trimmed.
 */
export function validateActivityEventRelatedEntityIdEvidence(input: {
  relatedEntityId: string | null;
}): string | null {
  if (input.relatedEntityId == null) return null;
  if (input.relatedEntityId !== input.relatedEntityId.trim()) {
    return "invalid_related_entity_id_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit activity-event related entity id is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertActivityEventRelatedEntityId(
  relatedEntityId: string | null
): string | null {
  const evidence = validateActivityEventRelatedEntityIdEvidence({
    relatedEntityId
  });
  if (evidence) {
    throw new Error("Activity event related entity id must be unpadded");
  }
  return relatedEntityId;
}
