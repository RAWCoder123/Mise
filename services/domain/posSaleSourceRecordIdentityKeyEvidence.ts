/**
 * Structural audit evidence for POS sale source_record_id identity keys.
 *
 * On current main, `pos_sales.source_record_id` is nullable and bounded only
 * by `length(trim(...)) between 1 and 200`. That CHECK rejects blank and
 * whitespace-only values, but it does not require trim-equality. The partial
 * unique index on `(restaurant_id, source_pos, source_record_id)` where
 * `source_record_id is not null` therefore accepts a padded twin beside an
 * unpadded row.
 *
 * Hosted Square sync inserts `left(sale->>'source_record_id', 200)` without
 * trim; the Edge normalizer mints unpadded `square_<order>_<uid>` keys, so the
 * hosted path stores clean ids in practice. Setup RPCs btrim before insert.
 * Trusted direct service_role inserts, fixtures, and future writers can still
 * stamp leading or trailing spaces and invent a parallel sale-line identity.
 * Idempotent replay, depletion joins, and planning that key sales by exact
 * `source_record_id` can then miss the forged twin or collide on conflict.
 *
 * This tip only fails closed when a non-null source_record_id retains
 * leading/trailing whitespace. Null remains a valid unknown-source-record
 * state. Length bounds stay with the existing CHECK; ASCII-C reattachments
 * stay with their own tips / PRs.
 */

/**
 * Domain rejection reason for a padded POS sale source record id.
 * Returns null when the value is null or already trimmed.
 */
export function validatePosSaleSourceRecordIdEvidence(input: {
  sourceRecordId: string | null;
}): string | null {
  if (input.sourceRecordId == null) return null;
  if (input.sourceRecordId !== input.sourceRecordId.trim()) {
    return "invalid_source_record_id_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit POS sale source record id is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertPosSaleSourceRecordId(
  sourceRecordId: string | null
): string | null {
  const evidence = validatePosSaleSourceRecordIdEvidence({ sourceRecordId });
  if (evidence) {
    throw new Error("POS sale source record id must be unpadded");
  }
  return sourceRecordId;
}
