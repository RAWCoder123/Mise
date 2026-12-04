/**
 * Structural audit evidence for restaurant-memory rule_reference identity keys.
 *
 * On current main, `public.restaurant_memories.rule_reference` is nullable text
 * with no shape CHECK. Leading/trailing whitespace and whitespace-only values
 * are accepted. The column is reserved single-line system correlation text
 * linking a restaurant memory to an autonomy rule (or equivalent rule
 * identity). Trusted direct service_role / superuser inserts and updates,
 * fixtures, and future writers can still stamp padding and invent a durable
 * memory-to-rule correlation identity that no longer exact-equals the sibling
 * `restaurant_autonomy_rules` / operating-plan rule reference used for replay.
 *
 * Open tip #607 adds `length(trim) 1..240` + cntrl COLLATE "C", which still
 * accepts padded non-empty values. Soft-null actor/time and `dedupe_key`
 * padded identity (#1390) stay with their own tips. This tip only fails closed
 * when a non-null `rule_reference` retains leading/trailing whitespace. Null
 * remains a valid unset rule correlation. Memory writers / correction RPCs are
 * not rewritten.
 */

/**
 * Domain rejection reason for a padded restaurant-memory rule reference.
 * Returns null when the value is null or already trimmed.
 */
export function validateRestaurantMemoryRuleReferenceEvidence(input: {
  ruleReference: string | null;
}): string | null {
  if (input.ruleReference == null) return null;
  if (input.ruleReference !== input.ruleReference.trim()) {
    return "invalid_rule_reference_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit restaurant-memory rule reference is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertRestaurantMemoryRuleReference(
  ruleReference: string | null
): string | null {
  const evidence = validateRestaurantMemoryRuleReferenceEvidence({
    ruleReference
  });
  if (evidence) {
    throw new Error("Restaurant memory rule reference must be unpadded");
  }
  return ruleReference;
}
