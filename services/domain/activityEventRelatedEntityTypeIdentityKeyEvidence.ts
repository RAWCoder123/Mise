/**
 * Structural audit evidence for activity-event related_entity_type identity keys.
 *
 * On current main, `public.activity_events.related_entity_type` is nullable text
 * with no shape CHECK. Leading/trailing whitespace and whitespace-only values
 * are accepted. Hosted `private.append_activity_event` (via
 * `public.service_append_activity_event`) stamps
 * `nullif(left(trim(p_related_entity_type), 80), '')` so the happy path stores a
 * trimmed related-entity type label (or null when unset / blank).
 * Trusted direct service_role / superuser inserts, fixtures, and future writers
 * can still stamp padding and invent a durable related-entity type label that
 * no longer exact-equals sibling operational_issues.related_entity_type /
 * ActivityRelatedEntityType vocabulary used for audit replay and filtering.
 *
 * This tip only fails closed when a non-null related_entity_type retains
 * leading/trailing whitespace. Null remains a valid unset related-entity type.
 * Length / ASCII-class / cntrl locale pins stay with their own tips
 * (including open #572 and #1200). Idempotency-key padding stays with tip
 * #1506 / #1880. Trigger-type / error-code padding stay with tip #1510 /
 * #1883 and #1514 / #1887. Related-entity-id / sequence-id /
 * trigger-reference padding stay with still-open alone-OK tips #1479 /
 * #1478 / #1481. Soft-seq onto tip #1894; soft additive with tip
 * activity_event and operational-issue related-entity padded tips (no
 * leave-alone retarget). Append RPCs are not rewritten.
 */

/**
 * Domain rejection reason for a padded activity-event related entity type.
 * Returns null when the value is null or already trimmed.
 */
export function validateActivityEventRelatedEntityTypeEvidence(input: {
  relatedEntityType: string | null;
}): string | null {
  if (input.relatedEntityType == null) return null;
  if (input.relatedEntityType !== input.relatedEntityType.trim()) {
    return "invalid_related_entity_type_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit activity-event related entity type is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertActivityEventRelatedEntityType(
  relatedEntityType: string | null
): string | null {
  const evidence = validateActivityEventRelatedEntityTypeEvidence({
    relatedEntityType
  });
  if (evidence) {
    throw new Error("Activity event related entity type must be unpadded");
  }
  return relatedEntityType;
}
