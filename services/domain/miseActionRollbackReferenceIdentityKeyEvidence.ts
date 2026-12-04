/**
 * Structural audit evidence for mise-action rollback_reference identity keys.
 *
 * On current main, `public.mise_actions.rollback_reference` is nullable text
 * with no shape CHECK. Leading/trailing whitespace and whitespace-only values
 * are accepted. Domain `markReversed` stamps `rollbackReference.trim()` so the
 * happy path stores a trimmed rollback identity. Trusted direct service_role /
 * superuser inserts and updates, fixtures, and future writers can still stamp
 * padding and invent a durable rollback identity that no longer exact-equals
 * the reversal evidence / correlational rollback reference used for audit
 * replay.
 *
 * This tip only fails closed when a non-null rollback_reference retains
 * leading/trailing whitespace. Null remains a valid unset rollback identity.
 * Length / ASCII-class / cntrl locale pins stay with their own tips
 * (including open #578). Reversed-without-evidence stays with #1306.
 * Decision / failure RPCs are not rewritten.
 */

/**
 * Domain rejection reason for a padded mise-action rollback reference.
 * Returns null when the value is null or already trimmed.
 */
export function validateMiseActionRollbackReferenceEvidence(input: {
  rollbackReference: string | null;
}): string | null {
  if (input.rollbackReference == null) return null;
  if (input.rollbackReference !== input.rollbackReference.trim()) {
    return "invalid_rollback_reference_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit mise-action rollback reference is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertMiseActionRollbackReference(
  rollbackReference: string | null
): string | null {
  const evidence = validateMiseActionRollbackReferenceEvidence({
    rollbackReference
  });
  if (evidence) {
    throw new Error("Mise action rollback reference must be unpadded");
  }
  return rollbackReference;
}
