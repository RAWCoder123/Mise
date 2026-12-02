/**
 * Structural audit evidence for operational finding-decision finding_id keys.
 *
 * On current main, `public.operational_finding_decisions.finding_id` is NOT NULL
 * text bounded only by `length(trim(...)) between 8 and 240`. That CHECK
 * accepts leading/trailing whitespace around an otherwise valid finding id.
 * Hosted `public.record_operational_finding_decision` already trims
 * `p_finding_id` before insert and exact-equals the trimmed value on
 * idempotent replay (`existing_decision.finding_id = trim(p_finding_id)`).
 * The restaurant+finding lookup index also stores the raw column value.
 *
 * Trusted direct service_role / superuser inserts, fixtures, and future
 * writers can still stamp padding and invent a durable finding identity that
 * no longer exact-equals sibling finding ids used for audit replay,
 * filtering, and manager-feedback matching.
 *
 * This tip only fails closed when finding_id retains leading/trailing
 * whitespace. Blank / short-after-trim values remain owned by the existing
 * length CHECK. Length / ASCII-class / cntrl locale pins stay with their own
 * tips (including open #442). Client event / idempotency padded identity
 * stays with #1385. The record RPC is not rewritten.
 */

/**
 * Domain rejection reason for a padded finding-decision finding id. Returns
 * null when the value is already trimmed.
 */
export function validateFindingDecisionFindingIdEvidence(input: {
  findingId: string;
}): string | null {
  if (input.findingId !== input.findingId.trim()) {
    return "invalid_identity_key_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit finding-decision finding id is padded.
 * Matches the hosted DB tip exception shape.
 */
export function assertFindingDecisionFindingId(findingId: string): string {
  const evidence = validateFindingDecisionFindingIdEvidence({ findingId });
  if (evidence) {
    throw new Error("Finding decision finding id must be unpadded");
  }
  return findingId;
}
