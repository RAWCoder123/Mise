/**
 * Structural audit evidence for operational-issue related-entity identity keys.
 *
 * On current main, `public.operational_issues.related_entity_id` and
 * `related_entity_type` are nullable text with no shape CHECK.
 * Leading/trailing whitespace and whitespace-only values are accepted. Hosted
 * `private.capture_operational_activity` (purchase_recommendations sync)
 * stamps literal `inventory_item` and `inventory_item_id::text`, so the happy
 * path stores trimmed correlational related-entity identities. Trusted direct
 * service_role / superuser inserts, fixtures, and future writers can still
 * stamp padding and invent durable related-entity identities that no longer
 * exact-equal sibling `activity_events.related_entity_id` /
 * `related_entity_type` correlation used for audit replay and filtering.
 *
 * This tip only fails closed when a non-null related-entity identity retains
 * leading/trailing whitespace. Null remains a valid unset related-entity
 * identity. Length / ASCII-class / cntrl locale pins stay with their own tips
 * (including open #617 and #616). Dedupe-key padding stays with #1391. The
 * purchase_recommendations sync trigger is not rewritten.
 */

/**
 * Domain rejection reason for a padded operational-issue related entity id.
 * Returns null when the value is null or already trimmed.
 */
export function validateOperationalIssueRelatedEntityIdEvidence(input: {
  relatedEntityId: string | null;
}): string | null {
  if (input.relatedEntityId == null) return null;
  if (input.relatedEntityId !== input.relatedEntityId.trim()) {
    return "invalid_identity_key_shape";
  }
  return null;
}

/**
 * Domain rejection reason for a padded operational-issue related entity type.
 * Returns null when the value is null or already trimmed.
 */
export function validateOperationalIssueRelatedEntityTypeEvidence(input: {
  relatedEntityType: string | null;
}): string | null {
  if (input.relatedEntityType == null) return null;
  if (input.relatedEntityType !== input.relatedEntityType.trim()) {
    return "invalid_identity_key_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit operational-issue related entity id is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertOperationalIssueRelatedEntityId(
  relatedEntityId: string | null
): string | null {
  const evidence = validateOperationalIssueRelatedEntityIdEvidence({
    relatedEntityId
  });
  if (evidence) {
    throw new Error("Operational issue related entity id must be unpadded");
  }
  return relatedEntityId;
}

/**
 * Fail closed when an explicit operational-issue related entity type is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertOperationalIssueRelatedEntityType(
  relatedEntityType: string | null
): string | null {
  const evidence = validateOperationalIssueRelatedEntityTypeEvidence({
    relatedEntityType
  });
  if (evidence) {
    throw new Error("Operational issue related entity type must be unpadded");
  }
  return relatedEntityType;
}
