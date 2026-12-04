/**
 * Structural audit evidence for recalculation-run identity keys.
 *
 * Hosted `public.record_recalculation_run` already trims `p_cycle_key` and
 * `p_idempotency_key` before insert. On current main, every other insert path
 * (service_role direct inserts, future writers) can still stamp leading or
 * trailing whitespace onto those NOT NULL identity columns.
 *
 * The existing length(trim(...)) CHECKs accept padded non-empty values, so the
 * unique index on `(restaurant_id, idempotency_key)` invents a parallel
 * identity beside the trimmed RPC row, and a padded `cycle_key` invents a
 * parallel correlation identity for the same attempt family.
 *
 * This tip fails closed when either identity key retains leading/trailing
 * whitespace. Blank and whitespace-only values remain owned by the existing
 * length CHECKs. Length bounds, ASCII/COLLATE pins, and schedule semantics
 * stay with their own PRs.
 */

/**
 * Domain rejection reason for a padded cycle key.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validateRecalculationCycleKeyEvidence(input: {
  cycleKey: string;
}): string | null {
  if (input.cycleKey !== input.cycleKey.trim()) {
    return "invalid_cycle_key_shape";
  }
  return null;
}

/**
 * Domain rejection reason for a padded idempotency key.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validateRecalculationIdempotencyKeyEvidence(input: {
  idempotencyKey: string;
}): string | null {
  if (input.idempotencyKey !== input.idempotencyKey.trim()) {
    return "invalid_idempotency_key_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit recalculation cycle key is blank or padded.
 * Matches the hosted DB tip exception shape for domain/future writers.
 */
export function assertRecalculationCycleKey(cycleKey: string): string {
  if (!cycleKey.trim()) {
    throw new Error("Recalculation runs require a cycle key.");
  }
  const evidence = validateRecalculationCycleKeyEvidence({ cycleKey });
  if (evidence) {
    throw new Error(
      "Recalculation run cycle key must be non-blank and unpadded"
    );
  }
  return cycleKey;
}

/**
 * Fail closed when an explicit recalculation idempotency key is blank or
 * padded. Matches the hosted DB tip exception shape for domain/future writers.
 */
export function assertRecalculationIdempotencyKey(idempotencyKey: string): string {
  if (!idempotencyKey.trim()) {
    throw new Error("Recalculation runs require an idempotency key.");
  }
  const evidence = validateRecalculationIdempotencyKeyEvidence({
    idempotencyKey
  });
  if (evidence) {
    throw new Error(
      "Recalculation run idempotency key must be non-blank and unpadded"
    );
  }
  return idempotencyKey;
}
